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
│                               │  ├── model           │   │
│                               │  ├── engine_registry │   │
│                               │  └── status          │   │
│                               │                      │   │
│                               │  shared/data/*.json  │   │
│                               │  omnivoice-server    │   │
│                               │  SQLite (sqlx)       │   │
│                               │  Audio I/O (cpal)    │   │
│                               └──────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### Tech Stack

| Layer | Technology |
|---|---|
| Desktop Shell | Tauri v2 |
| Rust Backend | Poem web framework + poem-openapi |
| TTS/STT Engine | OmniVoice (Sidecar Python process via local HTTP) |
| Frontend | React 19, TypeScript, Vike (SSG/SPA) |
| CSS | Tailwind CSS v4 + daisyUI v5 |
| Database | SQLite via `rusqlite` / `sqlx` |
| Audio I/O | `cpal` (recording), `rodio` (playback) |
| State Mgmt | Zustand + TanStack Query |
| Build Tool | Vite (underlying Vike) |
| Package Mgr | bun |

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
| High-frequency complex UI state (e.g., AudioEditor playhead, timeline) | Zustand (localized subscriptions via `useShallow`) |
| Form state | React Hook Form |
| Local component state | `useState` / `useReducer` |

### API Communication

The frontend communicates with the Rust backend exclusively via Tauri IPC:

**1. Tauri IPC Commands (RPC)**
```typescript
// src/lib/rpc.ts (Type-safe Tauri IPC wrapper)
import { rpc } from '@/lib/rpc';
import { tauriCommands } from '@/config/tauri';

export async function fetchProfiles(cursor?: string) {
  // Uses Tauri IPC instead of HTTP fetch
  return rpc(tauriCommands.getProfiles, { cursor, limit: 50 });
}
```

The app no longer uses HTTP `fetch` for data operations from the frontend; the Poem REST server is strictly for external integrations. All CRUD operations and OS-level operations use Tauri IPC.

**2. File Dialogs & OS Interactions**
```typescript
import { invoke } from '@tauri-apps/api/core';

// File dialog
const path = await invoke<string>('open_file_dialog', { accept: ['wav','mp3'] });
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
├── index/                 # @/pages/index → "/"  (Generate)
│   ├── _components/       # Private components
│   ├── _hooks/            # Private hooks
│   ├── +Page.tsx
│   └── +config.ts
├── profiles/
│   ├── _components/
│   ├── _validations/
│   └── +Page.tsx          # "/profiles"
├── history/
│   └── +Page.tsx          # "/history"
├── stories/
│   └── +Page.tsx          # "/stories"
├── models/
│   └── +Page.tsx          # "/models"
└── settings/
    └── +Page.tsx          # "/settings"
```

---

## 3. Backend Architecture

## High-Level Folder Structure

```text
omnivox/
├── shared/                # Universal shared data (e.g. JSON definitions)
│   └── data/              # Engine and language canonical definitions
├── src/                   # React Frontend (Tauri Webview)
│   ├── components/        # Reusable UI elements (Sidebar, Layout, Cards)
│   ├── pages/             # Vike page components
│   ├── stores/            # Zustand stores for state
│   ├── hooks/             # Custom React hooks
│   ├── config/            # API client config, utilities
│   ├── types/             # Shared TypeScript types
│   ├── styles/            # Global CSS (Tailwind + daisyUI)
│   └── utils/             # Utility functions
├── docs/                  # Project documentation (features, technical, rules)
├── .agents/               # Multi-Agent System Configuration
├── stitch/                # UI prototypes and designs
├── tasks/                 # Completed and ongoing tasks
├── src-tauri/             # Tauri + Rust backend
│   ├── migrations/        # SQLite migration files
│   ├── OmniVoice/         # Python backend for OmniVoice
│   └── src/               # Rust Backend Core (app_lib)
│       ├── main.rs                # Tauri setup, Poem server spawn, app lifecycle
│       ├── commands/              # Tauri IPC endpoints
│       │   ├── mod.rs
│       │   ├── audio.rs           # record_start, record_stop, playback_*
│       │   └── fs.rs              # open_file_dialog, get_app_data_dir
│       ├── api/                   # Poem HTTP route handlers
│       │   ├── mod.rs             # Route registration
│       │   ├── profiles.rs        # CRUD for voice profiles
│       │   ├── generations.rs     # Submit, list, cancel, delete generations
│       │   ├── stories.rs         # CRUD stories, manage clips, build story audio
│       │   └── models.rs          # List, download, delete models
│       ├── services/              # Pure business logic (no HTTP concerns)
│       │   ├── voice_service.rs   # TTS generation queue (Tokio bounded channel)
│       │   ├── profile_service.rs
│       │   ├── story_service.rs
│       │   ├── model_service.rs
│       │   ├── engine_registry.rs # Canonical engine definitions
│       │   └── status_service.rs  # Aggregated app status
│       ├── db/                    # Database layer
│       │   ├── mod.rs
│       │   ├── pool.rs            # sqlx connection pool setup
│       │   └── repos/             # Repository pattern per entity
│       └── audio/
│           ├── recorder.rs        # cpal microphone capture
│           ├── player.rs          # rodio output (managed globally)
│           └── merger.rs          # WAV concatenation for stories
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

GET    /api/v1/engines               # list all available engines and languages
GET    /api/v1/status                # poll global app status
GET    /api/v1/status/events         # SSE stream for all status changes
```

---

## 4. TTS Integration (OmniVoice Python Sidecar)

### OmniVoice Submodule & FastAPI Sidecar

Instead of directly compiling the ML models into the main Tauri app, OmniVox bundles the `OmniVoice` Python project as a git submodule. At runtime, the Tauri backend spawns the FastAPI server dynamically by running `uv run server.py` directly from the `src-tauri/OmniVoice` directory, which acts as a Tauri **sidecar**.
The Rust backend then communicates with this Python server via HTTP, which handles the actual TTS inference. This provides better isolation and prevents the main UI process from crashing if an inference thread panics or OOMs.

To ensure reproducible builds and version consistency, OmniVox uses a setup script (`scripts/setup_omnivoice.ts`) executed during the `postinstall` hook of `bun install`. This script automatically manages the `OmniVoice` git repo, fetching and checking out the specific version defined in `package.json` under `config.omnivoiceVersion`.

```rust
// src-tauri/build.rs
// Configures build triggers so that changes to OmniVoice/server.py or migrations
// will automatically rebuild the Tauri app context when necessary.
```

### Voice Generation Pipeline

```rust
// services/voice_service.rs
pub async fn process_job(
    job: &GenerationJob,
    db: &SqlitePool,
    app_data_dir: PathBuf,
    client: &reqwest::Client,
    sidecar_port: u16,
) -> Result<PathBuf> {
    let out_path = app_data_dir.join("generated").join(format!("{}.wav", job.id));
    
    // Instead of spawning a CLI subprocess, we send an HTTP request to the Python sidecar
    let sidecar_url = format!("http://127.0.0.1:{}/v1/audio/speech", sidecar_port);
    
    // ... payload construction and sidecar API invocation ...
    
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
    additional_settings TEXT,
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

### Recording (Frontend)

```
Microphone → Browser MediaRecorder API
           → Audio Blob (webm/mp4)
           → blobToWav encoder (custom utility)
           → WAV file Blob
           → base64 encoding → sent to backend via IPC
```

Recording is handled client-side in the React application (e.g. via `useAudioRecorder.ts`), and encodes to a standardized WAV format before interacting with the file system or backend.

### Playback (Frontend)

```
Generated WAV file (on disk)
  → backend read_audio_file (Tauri IPC)
  → Uint8Array Blob URL
  → Howler.js (Frontend)
  → OS audio output
```

Playback is managed entirely in the frontend using `Howler.js` via the `useHowler.ts` hook. The audio visualizations are rendered efficiently on a canvas via `Waveform.tsx`.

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
- **PyTorch Backend**: `OmniVoice` will use CUDA (NVIDIA), Metal (Apple Silicon), or CPU automatically — surfaced as a status in the Model Manager
- **Generation Queue**: Bounded concurrency prevents OOM from too many parallel inference tasks
- **SQLite WAL Mode**: Enabled for concurrent read performance while a generation job writes its result
