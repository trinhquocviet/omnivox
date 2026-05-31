# Agent Skill: Audio Pipeline

> Recording, playback, and story merge pipeline patterns in OmniVox.

---

## Overview

```
Input Sources
  ├── Microphone (cpal) → Recorder → WAV file → ref_audio for profiles
  └── File upload (Tauri dialog) → copy to app_data/profiles/

TTS Generation
  └── any-tts (OmniVoice) → WAV bytes → generated audio file

Playback
  └── rodio → global AudioPlayer singleton → OS audio output

Story Export
  └── N × WAV clips + gap silence → merged WAV/MP3 → story audio file
```

---

## Recording (cpal)

```rust
// audio/recorder.rs
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use hound::{WavWriter, WavSpec};
use std::sync::{Arc, Mutex};
use tokio::time::{sleep, Duration};

pub const MAX_RECORDING_SECS: u64 = 15;

pub struct Recorder {
    state: RecordingState,
}

enum RecordingState {
    Idle,
    Recording {
        samples: Arc<Mutex<Vec<f32>>>,
        stream: cpal::Stream,
        auto_stop_handle: tokio::task::JoinHandle<()>,
    },
}

impl Recorder {
    pub fn start(&mut self, on_auto_stop: impl Fn() + Send + 'static) -> anyhow::Result<()> {
        let host = cpal::default_host();
        let device = host.default_input_device()
            .ok_or_else(|| anyhow::anyhow!("No input device"))?;
        let config = device.default_input_config()?;

        let samples = Arc::new(Mutex::new(Vec::<f32>::new()));
        let samples_clone = samples.clone();

        let stream = device.build_input_stream(
            &config.into(),
            move |data: &[f32], _| {
                let mut buf = samples_clone.lock().unwrap();
                buf.extend_from_slice(data);
            },
            |err| tracing::error!("Recording error: {err}"),
            None,
        )?;
        stream.play()?;

        // Hard stop at 15 seconds
        let auto_stop_handle = tokio::spawn(async move {
            sleep(Duration::from_secs(MAX_RECORDING_SECS)).await;
            on_auto_stop();
        });

        self.state = RecordingState::Recording { samples, stream, auto_stop_handle };
        Ok(())
    }

    pub fn stop(&mut self, output_dir: &std::path::Path) -> anyhow::Result<std::path::PathBuf> {
        let RecordingState::Recording { samples, stream, auto_stop_handle } =
            std::mem::replace(&mut self.state, RecordingState::Idle)
        else {
            anyhow::bail!("Not recording");
        };

        auto_stop_handle.abort();
        drop(stream); // stops the stream

        let samples = samples.lock().unwrap().clone();
        let output_path = output_dir.join(format!("{}.wav", uuid::Uuid::new_v4()));

        // Write WAV
        let spec = WavSpec {
            channels: 1,
            sample_rate: 44100,
            bits_per_sample: 16,
            sample_format: hound::SampleFormat::Int,
        };
        let mut writer = WavWriter::create(&output_path, spec)?;
        for &sample in &samples {
            writer.write_sample((sample * i16::MAX as f32) as i16)?;
        }
        writer.finalize()?;

        Ok(output_path)
    }
}
```

---

## Playback (rodio)

```rust
// audio/player.rs
use rodio::{Decoder, OutputStream, Sink};
use std::{fs::File, io::BufReader, sync::Arc};
use tokio::sync::Mutex;

pub struct AudioPlayer {
    _stream: OutputStream,        // keep alive
    sink: Arc<Mutex<Option<Sink>>>,
}

impl AudioPlayer {
    pub fn new() -> anyhow::Result<Self> {
        let (_stream, stream_handle) = OutputStream::try_default()?;
        Ok(Self { _stream, sink: Arc::new(Mutex::new(None)) })
    }

    pub async fn play(&self, path: &std::path::Path) -> anyhow::Result<()> {
        self.stop().await?;

        let file = BufReader::new(File::open(path)?);
        let source = Decoder::new(file)?;

        let (_stream, stream_handle) = OutputStream::try_default()?;
        let sink = Sink::try_new(&stream_handle)?;
        sink.append(source);

        *self.sink.lock().await = Some(sink);
        Ok(())
    }

    pub async fn stop(&self) -> anyhow::Result<()> {
        if let Some(sink) = self.sink.lock().await.take() {
            sink.stop();
        }
        Ok(())
    }

    pub async fn pause(&self) {
        if let Some(sink) = self.sink.lock().await.as_ref() {
            sink.pause();
        }
    }

    pub async fn resume(&self) {
        if let Some(sink) = self.sink.lock().await.as_ref() {
            sink.play();
        }
    }

    pub async fn is_playing(&self) -> bool {
        self.sink.lock().await
            .as_ref()
            .map(|s| !s.is_paused() && !s.empty())
            .unwrap_or(false)
    }
}
```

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

```rust
// commands/audio.rs

#[tauri::command]
pub async fn start_recording(
    recorder: State<'_, Arc<Mutex<Recorder>>>,
    app: AppHandle,
) -> Result<(), String> {
    let app_clone = app.clone();
    let recorder_clone = recorder.inner().clone();

    let mut r = recorder.lock().await;
    r.start(move || {
        // Auto-stop callback — invoked after 15s
        let recorder_clone2 = recorder_clone.clone();
        let app2 = app_clone.clone();
        tokio::spawn(async move {
            let path = recorder_clone2.lock().await.stop(&get_profiles_dir(&app2)).unwrap();
            app2.emit("recording_auto_stopped", path.to_string_lossy().as_ref()).ok();
        });
    }).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn stop_recording(
    recorder: State<'_, Arc<Mutex<Recorder>>>,
    app: AppHandle,
) -> Result<String, String> {
    let profiles_dir = get_profiles_dir(&app);
    let path = recorder.lock().await
        .stop(&profiles_dir)
        .map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().into_owned())
}

#[tauri::command]
pub async fn play_audio(
    path: String,
    player: State<'_, Arc<AudioPlayer>>,
) -> Result<(), String> {
    player.play(std::path::Path::new(&path)).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn stop_playback(player: State<'_, Arc<AudioPlayer>>) -> Result<(), String> {
    player.stop().await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn pause_playback(player: State<'_, Arc<AudioPlayer>>) -> Result<(), String> {
    player.pause().await;
    Ok(())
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
