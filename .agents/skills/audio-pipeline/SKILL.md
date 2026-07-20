# Agent Skill: Audio Pipeline

> Recording, playback, and story merge pipeline patterns in OmniVox.

---

## Overview

```
Input Sources
  ├── Microphone → MediaRecorder (Frontend) → blobToWav → base64 → Backend (WAV file)
  └── File upload (Tauri dialog) → copy to app_data/profiles/

TTS Generation
  └── OmniVoice Binary Sidecar (Local HTTP) → WAV bytes/file → generated audio file

Playback
  └── read_audio_file (IPC) → Howler.js (Frontend) → OS audio output

Story Export
  └── N × WAV clips + gap silence → merged WAV/MP3 → story audio file
```

---

## Recording (Frontend)

Recording is handled exclusively in the React frontend using the `MediaRecorder` API. Since browser outputs vary (`webm`, `mp4`), OmniVox uses a custom `blobToWav` encoder to ensure strict `.wav` formatting before sending data to the backend.

```typescript
// pages/(app)/profiles/_components/ReferenceAudio/useAudioRecorder.ts
import { blobToWav } from '@/utils/wavEncoder';
//...
const mediaRecorder = new MediaRecorder(stream);
mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
mediaRecorder.onstop = async () => {
  const blob = new Blob(chunks, { type: 'audio/webm' });
  const wavBlob = await blobToWav(blob);
  
  // convert to base64 and send via IPC
  const buffer = await wavBlob.arrayBuffer();
  const bytes = Array.from(new Uint8Array(buffer));
  
  // Send bytes via Tauri IPC
  await rpc(tauriCommands.createProfile, { /* ... */ audioBytes: bytes, audioExtension: "wav" });
};
```

---

## Playback (Howler.js)

Audio playback and visualization are managed in the React frontend using `Howler.js` wrapped in a custom hook `useHowler.ts`. The backend simply serves the raw file bytes to the frontend.

```typescript
// components/Howler/useHowler.ts
import { Howl } from 'howler';
import { rpc } from '@/lib/rpc';

export function useHowler(audioPath: string) {
  // Fetch bytes via IPC
  const bytes = await rpc(tauriCommands.read_audio_file, { path: audioPath });
  const blob = new Blob([new Uint8Array(bytes)], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  
  // Init Howler
  const sound = new Howl({ src: [url], format: ['wav'] });
  sound.play();
  
  // ... state management
}
```

The visualization is handled by `Waveform.tsx` which renders path-batched blocks onto an `HTMLCanvasElement` using `requestAnimationFrame`.

---

## Story Audio Merge

```rust
// audio/merger.rs
use hound::{WavReader, WavWriter, WavSpec};
use std::path::Path;

pub struct ClipMergeInput<'a> {
    pub audio_path: &'a Path,
    pub gap_before_ms: u32,    // silence before this clip
}

pub fn merge_clips(
    clips: &[ClipMergeInput],
    output_path: &Path,
    sample_rate: u32,
) -> anyhow::Result<()> {
    let spec = WavSpec {
        channels: 1,
        sample_rate,
        bits_per_sample: 16,
        sample_format: hound::SampleFormat::Int,
    };

    let mut writer = WavWriter::create(output_path, spec)?;
    let silence_sample: i16 = 0;

    for clip in clips {
        // Write silence gap
        let gap_samples = (clip.gap_before_ms as u64 * sample_rate as u64 / 1000) as usize;
        for _ in 0..gap_samples {
            writer.write_sample(silence_sample)?;
        }

        // Write clip audio
        let mut reader = WavReader::open(clip.audio_path)?;
        for sample in reader.samples::<i16>() {
            writer.write_sample(sample?)?;
        }
    }

    writer.finalize()?;
    Ok(())
}
```

---

## Tauri Commands for Audio

Since recording and playback were moved to the frontend, the backend only provides commands for reading files and querying duration.

```rust
// commands/audio.rs

#[tauri::command]
pub fn read_audio_file(path: String) -> Result<Vec<u8>, String> {
    // Validates path and returns file bytes for frontend Howler.js
    std::fs::read(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_audio_duration_ms(path: String) -> Result<u64, String> {
    // Uses hound to parse WAV duration
    let reader = hound::WavReader::open(&path).map_err(|e| e.to_string())?;
    // ...
}
```

---

## Frontend: Recording Component

```tsx
// components/audio/RecordButton.tsx
import { useState, useRef } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

const MAX_RECORDING_MS = 15_000;

interface RecordButtonProps {
  onRecorded: (path: string) => void;
}

export function RecordButton({ onRecorded }: RecordButtonProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  const start = async () => {
    await invoke('start_recording');
    setIsRecording(true);
    setElapsed(0);
    intervalRef.current = setInterval(() => setElapsed(e => e + 100), 100);

    // Listen for auto-stop event from Rust
    const unlisten = await listen<string>('recording_auto_stopped', (event) => {
      clearInterval(intervalRef.current);
      setIsRecording(false);
      setElapsed(0);
      onRecorded(event.payload);
      unlisten();
    });
  };

  const stop = async () => {
    const path = await invoke<string>('stop_recording');
    clearInterval(intervalRef.current);
    setIsRecording(false);
    setElapsed(0);
    onRecorded(path);
  };

  const progress = Math.min(elapsed / MAX_RECORDING_MS, 1);
  const remaining = Math.max(0, MAX_RECORDING_MS - elapsed) / 1000;

  return (
    <div className="flex flex-col gap-2">
      {isRecording && (
        <progress className="progress progress-error w-full" value={progress * 100} max={100} />
      )}
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`btn ${isRecording ? 'btn-error' : 'btn-outline'}`}
          onClick={isRecording ? stop : start}
        >
          {isRecording ? `Stop (${remaining.toFixed(1)}s)` : '● Record'}
        </button>
        {isRecording && <span className="text-error text-sm animate-pulse">Recording...</span>}
      </div>
    </div>
  );
}
```

---

## File Format Notes

- **Reference audio** (profiles): stored as WAV 16-bit 44.1kHz mono
- **Generated audio** (output): WAV 16-bit by default, configurable to MP3
- **Story export**: WAV (lossless) or MP3 (configurable)
- All file writing uses `hound` crate for WAV and `mp3lame-sys` for optional MP3 export
- Audio files for profiles live in `{app_data_dir}/profiles/`
- Generated files live in `{app_data_dir}/generated/`
- Story files live in `{app_data_dir}/stories/`
