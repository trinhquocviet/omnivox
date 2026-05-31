# Technical Architecture

---

## 1. System Overview

OmniVox is a **Tauri 2.0** desktop application. The Tauri shell manages the native window, OS integrations (file dialogs, audio devices, system tray), and bundles both a Rust backend process and a React frontend.

```
┌─────────────────────────────────────────────────────────┐
│                      OS Process                         │
│                                                         │
│   ┌─────────────────┐        ┌──────────────────────┐   │
│   │  WebView (UI)   │        │   Rust Core Process  │   │
│   │                 │        │                      │   │
│   │  React + Vike   │◄──────►│  Tauri IPC Commands  │   │
│   │  TypeScript     │ invoke │                      │   │
│   │  TailwindCSS    │        │  Poem HTTP Server    │   │
│   │  daisyUI        │◄──────►│  :localhost:PORT     │   │
│   │                 │ fetch  │                      │   │
│   └─────────────────┘        │  Services            │   │
│                               │  ├── voice           │   │
│                               │  ├── profile         │   │
│                               │  ├── story           │   │
│                               │  └── model           │   │
│                               │                      │   │
│                               │  omnivoice-rs        │   │
│                               │  SQLite (sqlx)       │   │
│                               │  Audio I/O (cpal)    │   │
│                               └──────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Frontend Architecture

### Framework: Vike + React + TypeScript

**Why Vike instead of Next.js?**
Vike (formerly `vite-plugin-ssr`) is a Vite-native page framework that gives full control over rendering mode. For a desktop Tauri app, we use it in **SPA/client-side rendering mode** — no SSR server is needed. It provides:
- File-based routing (`src/pages/`)
- Code splitting per page
- Full TypeScript support
- Easy Vite plugin integration

**Rendering Mode**
All pages render client-side (CSR). No SSR. Tauri serves the pre-built static bundle via its built-in asset server.

### State Management

| Concern | Tool |
|---|---|
| Server/API state (fetch, cache, refetch) | TanStack Query v5 |
| Global UI state (current audio, sidebar, theme) | Zustand |
| Form state | React Hook Form |
| Local component state | `useState` / `useReducer` |

### API Communication

The frontend communicates with the Rust backend via two channels:

**1. HTTP REST (primary data operations)**
```typescript
// src/lib/api.ts
const BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:4892';

export async function getProfiles(): Promise<Profile[]> {
  const res = await fetch(`${BASE}/api/v1/profiles`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
```

**2. Tauri IPC Commands (OS-level operations)**
```typescript
import { invoke } from '@tauri-apps/api/core';

// File dialog
const path = await invoke<string>('open_file_dialog', { accept: ['wav','mp3'] });

// Start recording
await invoke('start_recording');

// Stop recording and get path
const audioPath = await invoke<string>('stop_recording');
```

**3. Server-Sent Events (live status updates)**
```typescript
// src/hooks/useGenerationQueue.ts
const es = new EventSource(`${BASE}/api/v1/generations/events`);
es.onmessage = (e) => {
  const update: GenerationStatusUpdate = JSON.parse(e.data);
  queryClient.setQueryData(['generation', update.id], update);
};
```

### Page / Component Structure

```
src/pages/
├── index/                 # @/pages/index → "/"  (Voice Clone)
│   ├── +Page.tsx
│   └── +config.ts
├── profiles/
│   ├── +Page.tsx          # "/profiles"  (list)
│   └── @id/
│       └── +Page.tsx      # "/profiles/:id"  (edit)
├── history/
│   └── +Page.tsx          # "/history"
├── stories/
│   ├── +Page.tsx          # "/stories"  (list)
│   └── @id/
│       └── +Page.tsx      # "/stories/:id"  (story editor)
├── models/
│   └── +Page.tsx          # "/models"
└── settings/
    └── +Page.tsx          # "/settings"
```

---

## 3. Backend Architecture

### Rust Crate Layout

```
src-tauri/src/
├── main.rs                # Tauri setup, Poem server spawn, app lifecycle
├── commands/              # Tauri IPC endpoints
│   ├── mod.rs
│   ├── audio.rs           # record_start, record_stop, playback_*
│   └── fs.rs              # open_file_dialog, get_app_data_dir
├── api/                   # Poem HTTP route handlers
│   ├── mod.rs             # Route registration
│   ├── profiles.rs        # CRUD for voice profiles
│   ├── generations.rs     # Submit, list, cancel, delete generations
│   ├── stories.rs         # CRUD stories, manage clips, build story audio
│   └── models.rs          # List, download, delete models
├── services/              # Pure business logic (no HTTP concerns)
│   ├── voice_service.rs   # TTS generation queue (Tokio bounded channel)
│   ├── profile_service.rs
│   ├── story_service.rs
│   └── model_service.rs
├── db/                    # Database layer
│   ├── mod.rs
│   ├── pool.rs            # sqlx connection pool setup
│   ├── migrations/        # *.sql migration files
│   └── repos/             # Repository pattern per entity
│       ├── profile_repo.rs
│       ├── generation_repo.rs
│       ├── story_repo.rs
│       └── model_repo.rs
└── audio/
    ├── recorder.rs        # cpal microphone capture
    ├── player.rs          # rodio output (managed globally)
    └── merger.rs          # WAV concatenation for stories
```

### Poem HTTP Server

The Poem server starts on an OS-assigned local port and runs inside a Tokio runtime. The port is communicated to the frontend via a Tauri app state variable (set before the WebView loads).

```rust
// main.rs (simplified)
#[tokio::main]
async fn main() {
    let db_pool = db::init().await.expect("DB init failed");
    let voice_queue = services::voice_service::start_queue(db_pool.clone());

    let api = Route::new()
        .nest("/api/v1", api::router(db_pool.clone(), voice_queue.clone()));

    tauri::Builder::default()
        .manage(AppState { db_pool, voice_queue })
        .invoke_handler(tauri::generate_handler![
            commands::audio::start_recording,
            commands::audio::stop_recording,
            commands::fs::open_file_dialog,
        ])
        .setup(|app| {
            let handle = app.handle();
            tokio::spawn(async move {
                Server::new(TcpListener::bind("127.0.0.1:0"))
                    .run(api)
                    .await
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Tauri run failed");
}
```

### API Routes

```
GET    /api/v1/profiles              # list all profiles
POST   /api/v1/profiles              # create profile
GET    /api/v1/profiles/:id          # get single profile
PUT    /api/v1/profiles/:id          # update profile
DELETE /api/v1/profiles/:id          # delete profile

GET    /api/v1/generations           # list history (paginated, filterable)
POST   /api/v1/generations           # submit new generation
GET    /api/v1/generations/:id       # get single entry
DELETE /api/v1/generations/:id       # delete entry + audio file
POST   /api/v1/generations/:id/cancel    # cancel pending/running
POST   /api/v1/generations/:id/regenerate # re-queue with same params
GET    /api/v1/generations/events    # SSE stream for live status

GET    /api/v1/stories               # list stories
POST   /api/v1/stories               # create story
GET    /api/v1/stories/:id           # get story with clips
PUT    /api/v1/stories/:id           # update story metadata
DELETE /api/v1/stories/:id           # delete story
POST   /api/v1/stories/:id/clips     # add clip
DELETE /api/v1/stories/:id/clips/:clip_id
PATCH  /api/v1/stories/:id/clips/reorder   # update positions
POST   /api/v1/stories/:id/build     # trigger audio combine job
GET    /api/v1/stories/:id/audio     # stream the built audio file

GET    /api/v1/models                # list all models (local + remote catalog)
POST   /api/v1/models/:id/download   # start download
DELETE /api/v1/models/:id            # delete local files
GET    /api/v1/models/events         # SSE for download progress
```

---

## 4. TTS Integration (omnivoice-rs / OmniVoice)

### Voice Generation Pipeline

```rust
// services/voice_service.rs
use omnivoice_infer::{OmniVoiceModel, TtsRequest};

pub async fn generate(job: &GenerationJob, db: &Pool) -> Result<PathBuf> {
    // 1. Load (or reuse cached) model
    let model = model_cache::get_or_load::<OmniVoiceModel>(&job.model_path).await?;

    // 2. Build request
    let req = TtsRequest {
        text: job.text.clone(),
        language: Some(job.language.clone()),
        reference_audio: job.ref_audio_path.as_deref().map(load_audio),
        instruct: job.instruct.clone(),
        ..Default::default()
    };

    // 3. Run inference (async, cancellable)
    let wav_bytes = model.generate(req).await?;

    // 4. Write to disk
    let out_path = app_data_dir().join("generated").join(format!("{}.wav", job.id));
    std::fs::write(&out_path, wav_bytes)?;

    Ok(out_path)
}
```

### Generation Queue

```rust
// services/voice_service.rs — task queue
const MAX_CONCURRENT: usize = 2; // configurable via settings

pub fn start_queue(db: Pool) -> QueueHandle {
    let (tx, rx) = tokio::sync::mpsc::channel::<GenerationJob>(256);
    let semaphore = Arc::new(Semaphore::new(MAX_CONCURRENT));

    tokio::spawn(async move {
        while let Some(job) = rx.recv().await {
            let permit = semaphore.clone().acquire_owned().await.unwrap();
            let db = db.clone();
            tokio::spawn(async move {
                let _permit = permit; // dropped when task finishes
                process_job(job, &db).await;
            });
        }
    });

    QueueHandle { sender: tx }
}
```

---

## 5. Database Schema

### SQLite via sqlx

All migrations live in `src-tauri/src/db/migrations/` as numbered `.sql` files.

```sql
-- 001_initial.sql

CREATE TABLE voice_profiles (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    language TEXT NOT NULL,
    ref_audio_path TEXT NOT NULL,
    ref_text TEXT,
    instruct TEXT,
    default_engine TEXT NOT NULL DEFAULT 'omnivoice',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE generation_history (
    id TEXT PRIMARY KEY,
    profile_id TEXT,
    profile_snapshot TEXT NOT NULL,   -- JSON blob
    text TEXT NOT NULL,
    language TEXT NOT NULL,
    engine TEXT NOT NULL DEFAULT 'omnivoice',
    status TEXT NOT NULL DEFAULT 'pending',
    output_path TEXT,
    error_message TEXT,
    duration_ms INTEGER,
    created_at TEXT NOT NULL,
    completed_at TEXT,
    FOREIGN KEY (profile_id) REFERENCES voice_profiles(id) ON DELETE SET NULL
);

CREATE TABLE stories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    built_audio_path TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE story_clips (
    id TEXT PRIMARY KEY,
    story_id TEXT NOT NULL,
    generation_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    gap_ms INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE CASCADE,
    FOREIGN KEY (generation_id) REFERENCES generation_history(id) ON DELETE CASCADE
);

CREATE TABLE model_downloads (
    id TEXT PRIMARY KEY,           -- e.g. "omnivoice-base"
    engine TEXT NOT NULL,
    model_type TEXT NOT NULL,
    local_path TEXT,
    status TEXT NOT NULL DEFAULT 'available',
    download_progress REAL,
    downloaded_at TEXT
);
```

---

## 6. Audio Pipeline

### Recording

```
Microphone → cpal AudioInputStream
           → ring buffer (f32 PCM)
           → on stop_recording: encode to WAV (hound crate)
           → write to temp file
           → return path via Tauri command
```

Max recording time enforced by a Tokio timeout that fires `stop_recording` automatically after 15 seconds.

### Playback

```
Generated WAV file
  → rodio Sink
  → OS audio output
  → global singleton (AppAudioPlayer)
```

Only one `Sink` is active at a time. The global player is held in Tauri `AppState` and controlled via Tauri IPC commands or direct calls from services.

### Story Audio Merge

```
Clip 1 WAV + gap_ms silence
  + Clip 2 WAV + gap_ms silence
  + ...
  = merged f32 PCM samples
  → encode to WAV (hound) or MP3 (mp3lame-sys)
  → write to stories output dir
```

---

## 7. Configuration & Paths

| Path | Purpose |
|---|---|
| `{app_data_dir}/omnivox.db` | SQLite database |
| `{app_data_dir}/profiles/` | Uploaded/recorded ref audio files |
| `{app_data_dir}/generated/` | Generated voice audio files |
| `{app_data_dir}/models/` | Downloaded model weights |
| `{app_data_dir}/stories/` | Built story audio files |
| `{app_config_dir}/settings.json` | User settings |

`{app_data_dir}` resolves via `tauri::api::path::app_data_dir()`.

---

## 8. Security Considerations

- The Poem server binds to `127.0.0.1` only (not `0.0.0.0`) — no network exposure
- No external API calls are made unless user explicitly triggers a model download
- File paths passed to Rust commands are validated to be within `app_data_dir`
- Tauri's `allowlist` restricts which APIs the WebView can access
- No user credentials stored; no cloud sync

---

## 9. Performance Notes

- **Model Loading**: OmniVoice model weights are loaded once and cached in an `Arc<Mutex<ModelCache>>` to avoid re-loading per generation
- **Candle Backend**: `omnivoice-rs` will use CUDA (NVIDIA), Metal (Apple Silicon), or CPU automatically — surfaced as a status in the Model Manager
- **Generation Queue**: Bounded concurrency prevents OOM from too many parallel inference tasks
- **SQLite WAL Mode**: Enabled for concurrent read performance while a generation job writes its result
