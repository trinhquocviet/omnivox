# Agent Skill: Backend Rust

> Patterns and conventions for working with the Rust backend in OmniVox.

---

## Stack

- **Tauri 2.x** — desktop shell, IPC commands, app lifecycle
- **Poem** + `poem-openapi` — HTTP API server
- **tokio** — async runtime
- **sqlx** — SQLite async queries
- **any-tts** — TTS/STT inference (OmniVoice primary)
- **thiserror** — domain errors
- **serde** — JSON serialization
- **tracing** — structured logging
- **tokio-util** — cancellation tokens

---

## File Structure

```
src-tauri/src/
├── main.rs                  # App entry, Tauri setup, Poem server spawn
├── commands/                # Tauri IPC (invoke from frontend)
│   ├── mod.rs
│   ├── audio.rs
│   └── fs.rs
├── api/                     # Poem HTTP handlers (thin layer)
│   ├── mod.rs               # Route registration
│   ├── profiles.rs
│   ├── generations.rs
│   ├── stories.rs
│   └── models.rs
├── services/                # Business logic (no HTTP types)
│   ├── mod.rs
│   ├── voice_service.rs
│   ├── profile_service.rs
│   ├── story_service.rs
│   └── model_service.rs
├── db/
│   ├── mod.rs
│   ├── pool.rs
│   ├── models.rs
│   ├── migrations/
│   └── repos/
└── audio/
    ├── recorder.rs
    ├── player.rs
    └── merger.rs
```

---

## Pattern: Poem API Handler

Handlers are thin. Business logic lives in services.

```rust
// api/profiles.rs
use poem::{handler, web::{Data, Json, Path}, Result};
use poem_openapi::{OpenApi, param::Path as OAPath, payload::Json as OAJson};
use crate::{services::profile_service, db::models::VoiceProfile, AppState};

pub struct ProfileApi;

#[OpenApi]
impl ProfileApi {
    /// List all voice profiles
    #[oai(path = "/profiles", method = "get")]
    pub async fn list(
        &self,
        state: Data<&AppState>,
    ) -> poem::Result<OAJson<Vec<VoiceProfile>>> {
        let profiles = profile_service::list(&state.db).await
            .map_err(internal_error)?;
        Ok(OAJson(profiles))
    }

    /// Create a new voice profile
    #[oai(path = "/profiles", method = "post")]
    pub async fn create(
        &self,
        state: Data<&AppState>,
        body: OAJson<CreateProfileRequest>,
    ) -> poem::Result<OAJson<VoiceProfile>> {
        let profile = profile_service::create(&state.db, body.0).await
            .map_err(|e| match e {
                ProfileError::InvalidAudio { .. } => poem::Error::from_status(StatusCode::UNPROCESSABLE_ENTITY),
                _ => internal_error(e),
            })?;
        Ok(OAJson(profile))
    }
}

fn internal_error(e: impl std::fmt::Display) -> poem::Error {
    tracing::error!("Internal error: {e}");
    poem::Error::from_status(StatusCode::INTERNAL_SERVER_ERROR)
}
```

---

## Pattern: Service Layer

```rust
// services/profile_service.rs
use sqlx::SqlitePool;
use crate::db::{models::VoiceProfile, repos::profile_repo};

#[derive(Debug, thiserror::Error)]
pub enum ProfileError {
    #[error("Profile not found: {id}")]
    NotFound { id: String },
    #[error("Invalid audio path: {path}")]
    InvalidAudio { path: String },
    #[error(transparent)]
    Database(#[from] sqlx::Error),
}

pub async fn create(pool: &SqlitePool, req: CreateProfileRequest) -> Result<VoiceProfile, ProfileError> {
    // 1. Validate
    if !std::path::Path::new(&req.ref_audio_path).exists() {
        return Err(ProfileError::InvalidAudio { path: req.ref_audio_path });
    }

    // 2. Persist
    let profile = profile_repo::create(pool, &req).await?;

    tracing::info!(profile_id = %profile.id, "Created voice profile: {}", profile.title);
    Ok(profile)
}
```

---

## Pattern: Generation Queue

```rust
// services/voice_service.rs
use std::sync::Arc;
use tokio::sync::{mpsc, Semaphore};
use tokio_util::sync::CancellationToken;

pub struct QueueHandle {
    pub sender: mpsc::Sender<GenerationJob>,
    pub cancellations: Arc<DashMap<String, CancellationToken>>,
}

pub fn start_queue(db: SqlitePool, max_concurrent: usize) -> QueueHandle {
    let (tx, mut rx) = mpsc::channel::<GenerationJob>(256);
    let semaphore = Arc::new(Semaphore::new(max_concurrent));
    let cancellations: Arc<DashMap<String, CancellationToken>> = Arc::new(DashMap::new());
    let cancellations_clone = cancellations.clone();

    tokio::spawn(async move {
        while let Some(job) = rx.recv().await {
            let permit = Arc::clone(&semaphore).acquire_owned().await.unwrap();
            let db = db.clone();
            let token = CancellationToken::new();
            cancellations_clone.insert(job.id.clone(), token.clone());

            tokio::spawn(async move {
                let _permit = permit;
                tokio::select! {
                    result = process_job(&job, &db) => {
                        match result {
                            Ok(path) => update_status(&db, &job.id, "completed", Some(path)).await,
                            Err(e) => update_status_error(&db, &job.id, &e.to_string()).await,
                        }
                    }
                    _ = token.cancelled() => {
                        update_status(&db, &job.id, "cancelled", None).await;
                    }
                }
            });
        }
    });

    QueueHandle { sender: tx, cancellations }
}
```

---

## Pattern: Tauri Command

```rust
// commands/audio.rs
use tauri::{AppHandle, State};
use crate::audio::recorder::Recorder;

#[tauri::command]
pub async fn start_recording(
    app: AppHandle,
    recorder: State<'_, Arc<Mutex<Recorder>>>,
) -> Result<(), String> {
    let mut r = recorder.lock().await;
    r.start().map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn stop_recording(
    recorder: State<'_, Arc<Mutex<Recorder>>>,
) -> Result<String, String> {
    let mut r = recorder.lock().await;
    let path = r.stop().map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().into_owned())
}
```

Register in `main.rs`:
```rust
.invoke_handler(tauri::generate_handler![
    commands::audio::start_recording,
    commands::audio::stop_recording,
    commands::fs::open_file_dialog,
])
```

---

## Pattern: Tracing / Logging

```rust
use tracing::{info, warn, error, debug, instrument};

// Always add span context for generation jobs
#[instrument(skip(pool), fields(job_id = %job.id))]
async fn process_job(job: &GenerationJob, pool: &SqlitePool) -> anyhow::Result<PathBuf> {
    debug!("Starting TTS inference");
    // ...
    info!(duration_ms = %elapsed.as_millis(), "Generation completed");
    Ok(output_path)
}
```

Initialize tracing in `main.rs`:
```rust
tracing_subscriber::fmt()
    .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
    .init();
```

---

## any-tts Integration Notes

```toml
# Cargo.toml
[dependencies]
any-tts = { version = "0.1", features = ["omnivoice", "download"] }
```

Key types:
- `ModelType::OmniVoice` — primary engine
- `TtsRequest { text, language, reference_audio, instruct, cfg_scale, max_tokens }`
- `load_model(ModelType, config)` → `Box<dyn TtsModel>`
- `model.generate(req).await` → `Vec<u8>` (WAV bytes)

OmniVoice supported languages (partial): `auto`, `en`, `zh`, `ja`, `ko`, `de`, `fr`, `es`, `pt`, `ru`, `it`, `vi`, `th`, `ar`, `hi`, `id`

Model cache pattern:
```rust
use std::sync::Arc;
use tokio::sync::Mutex;

pub struct ModelCache {
    inner: Arc<Mutex<HashMap<String, Box<dyn TtsModel>>>>,
}

impl ModelCache {
    pub async fn get_or_load(&self, engine: &str, path: &Path) -> anyhow::Result<Arc<dyn TtsModel>> {
        // ...
    }
}
```

---

## Cargo.toml Key Dependencies

```toml
[dependencies]
tauri = { version = "2", features = ["protocol-asset"] }
poem = "3"
poem-openapi = { version = "5", features = ["swagger-ui"] }
sqlx = { version = "0.8", features = ["sqlite", "runtime-tokio", "macros", "migrate"] }
any-tts = { version = "0.1", features = ["omnivoice", "download"] }
tokio = { version = "1", features = ["full"] }
tokio-util = { version = "0.7" }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
thiserror = "1"
anyhow = "1"
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter"] }
uuid = { version = "1", features = ["v4"] }
chrono = { version = "0.4", features = ["serde"] }
hound = "3"          # WAV encoding/decoding
cpal = "0.15"        # Audio input
rodio = "0.19"       # Audio output
dashmap = "5"        # Concurrent hashmap for cancellation tokens
```
