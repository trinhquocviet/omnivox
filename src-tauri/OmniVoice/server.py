import os
import io
import time
import torch
import logging
import threading
import traceback
import multiprocessing
import uvicorn
import signal
from typing import Optional
from fastapi import FastAPI, HTTPException, Response
from pydantic import BaseModel
import soundfile as sf

from omnivoice.models.omnivoice import OmniVoice, OmniVoiceGenerationConfig

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.info("[SIDECAR READY] Server started and ready to accept requests.")
    yield

app = FastAPI(title="OmniVoice Server", lifespan=lifespan)

import sys

logging.basicConfig(
    stream=sys.stdout, 
    level=logging.DEBUG, 
    format='%(asctime)s %(levelname)s %(message)s'
)

omni_voice_model: Optional[OmniVoice] = None
model_initialization_lock = threading.Lock()

class LoadRequest(BaseModel):
    model_id: str = "k2-fsa/OmniVoice"
    device: Optional[str] = None

class GenerateRequest(BaseModel):
    text: str
    language: Optional[str] = None
    ref_audio: Optional[str] = None
    ref_text: Optional[str] = None
    instruct: Optional[str] = None
    inference_steps: int = 32
    guidance_scale: float = 2.0
    speed: float = 1.0
    duration: Optional[float] = None
    t_shift: float = 0.1
    denoise: bool = True
    preprocess_prompt: bool = True
    postprocess_output: bool = True
    layer_penalty_factor: float = 5.0
    position_temperature: float = 5.0
    class_temperature: float = 0.0

def _get_best_device() -> str:
    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"

def _ensure_model_is_loaded():
    global omni_voice_model
    if omni_voice_model is None:
        with model_initialization_lock:
            if omni_voice_model is None:
                logging.info("Model not loaded, loading default k2-fsa/OmniVoice...")
                device = _get_best_device()
                omni_voice_model = OmniVoice.from_pretrained(
                    "k2-fsa/OmniVoice", device_map=device, dtype=torch.float16
                )

def _build_generation_config(request: GenerateRequest) -> OmniVoiceGenerationConfig:
    return OmniVoiceGenerationConfig(
        num_step=request.inference_steps,
        guidance_scale=request.guidance_scale,
        t_shift=request.t_shift,
        denoise=request.denoise,
        preprocess_prompt=request.preprocess_prompt,
        postprocess_output=request.postprocess_output,
        layer_penalty_factor=request.layer_penalty_factor,
        position_temperature=request.position_temperature,
        class_temperature=request.class_temperature,
    )

def _build_generation_parameters(request: GenerateRequest, generation_config: OmniVoiceGenerationConfig) -> dict:
    global omni_voice_model
    generation_parameters = {
        "text": request.text,
        "language": request.language,
        "generation_config": generation_config,
    }
    
    if request.speed != 1.0:
        generation_parameters["speed"] = request.speed
    if request.duration is not None and request.duration > 0:
        generation_parameters["duration"] = request.duration

    if request.ref_audio:
        generation_parameters["voice_clone_prompt"] = omni_voice_model.create_voice_clone_prompt(
            ref_audio=request.ref_audio,
            ref_text=request.ref_text,
            preprocess_prompt=request.preprocess_prompt,
        )

    if request.instruct and request.instruct.strip():
        generation_parameters["instruct"] = request.instruct.strip()
        
    return generation_parameters

def _encode_audio_to_wav(audio_data, sampling_rate: int) -> bytes:
    wav_audio_buffer = io.BytesIO()
    sf.write(wav_audio_buffer, audio_data, sampling_rate, format='WAV')
    wav_audio_buffer.seek(0)
    return wav_audio_buffer.read()

@app.get("/status")
def status():
    return {
        "status": "loaded" if omni_voice_model is not None else "ready"
    }

@app.post("/load")
def load_model(request: LoadRequest):
    global omni_voice_model
    with model_initialization_lock:
        if omni_voice_model is not None:
            return {"message": "Model is already loaded", "status": "loaded"}
        
        device = request.device or _get_best_device()
        logging.info(f"Loading model {request.model_id} on {device}...")
        try:
            omni_voice_model = OmniVoice.from_pretrained(
                request.model_id, device_map=device, dtype=torch.float16
            )
            return {"message": "Model loaded successfully", "status": "loaded"}
        except Exception as e:
            logging.error(f"Failed to load model: {e}")
            raise HTTPException(status_code=500, detail=str(e))

@app.post("/unload")
def unload_model():
    global omni_voice_model
    with model_initialization_lock:
        if omni_voice_model is not None:
            del omni_voice_model
            omni_voice_model = None
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
            if torch.backends.mps.is_available():
                torch.mps.empty_cache()
            return {"message": "Model unloaded successfully", "status": "ready"}
        return {"message": "Model is not loaded", "status": "ready"}

@app.post("/shutdown")
def shutdown():
    def _exit():
        time.sleep(0.5)
        try:
            unload_model()
        except Exception as e:
            logging.error(f"Error unloading model during shutdown: {e}")
        os._exit(0)
    
    threading.Thread(target=_exit, daemon=True).start()
    return {"message": "Shutting down"}

@app.post("/generate")
def generate(request: GenerateRequest):
    global omni_voice_model
    try:
        _ensure_model_is_loaded()

        logging.info(f"Generating audio for: {request.text[:80]}...")
        
        generation_config = _build_generation_config(request)
        generation_parameters = _build_generation_parameters(request, generation_config)
        
        generated_audio_data = omni_voice_model.generate(**generation_parameters)
        
        wav_audio_bytes = _encode_audio_to_wav(generated_audio_data[0], omni_voice_model.sampling_rate)
        
        return Response(content=wav_audio_bytes, media_type="audio/wav")
    except Exception as e:
        logging.error(f"Failed to generate audio: {e}")
        logging.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

def monitor_parent(pid: int):
    while True:
        try:
            if hasattr(os, 'getppid') and os.getppid() == 1:
                logging.info("Reparented to init. Parent is dead. Terminating.")
                try:
                    unload_model()
                except Exception:
                    pass
                os._exit(0)

            if os.name == 'posix':
                try:
                    os.kill(pid, 0)
                except OSError:
                    logging.info("Parent process is dead. Terminating server.")
                    try:
                        unload_model()
                    except Exception:
                        pass
                    os._exit(0)
            else:
                import ctypes
                process = ctypes.windll.kernel32.OpenProcess(0x1000, False, pid)
                if process == 0:
                    logging.info("Parent process is dead. Terminating server.")
                    try:
                        unload_model()
                    except Exception:
                        pass
                    os._exit(0)
                else:
                    exit_code = ctypes.c_ulong()
                    ctypes.windll.kernel32.GetExitCodeProcess(process, ctypes.byref(exit_code))
                    ctypes.windll.kernel32.CloseHandle(process)
                    if exit_code.value != 259: # STILL_ACTIVE
                        logging.info("Parent process is dead. Terminating server.")
                        try:
                            unload_model()
                        except Exception:
                            pass
                        os._exit(0)
        except Exception as e:
            logging.error(f"Error in monitor_parent: {e}")
        time.sleep(1)

def handle_sigterm(*args):
    logging.info("Received SIGTERM/SIGINT. Terminating server.")
    try:
        unload_model()
    except Exception:
        pass
    os._exit(0)

if __name__ == "__main__":
    multiprocessing.freeze_support()
    
    try:
        signal.signal(signal.SIGTERM, handle_sigterm)
        signal.signal(signal.SIGINT, handle_sigterm)
    except Exception:
        pass

    parent_pid = os.environ.get("PARENT_PID")
    if parent_pid:
        threading.Thread(target=monitor_parent, args=(int(parent_pid),), daemon=True).start()
        
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="127.0.0.1", port=port, reload=False)
