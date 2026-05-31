# Database Design

> SQLite schema, migration strategy, and data access patterns for OmniVox.

---

## Setup

OmniVox uses **SQLite** via the `sqlx` crate with compile-time query checking.

```toml
# Cargo.toml
[dependencies]
sqlx = { version = "0.8", features = ["sqlite", "runtime-tokio", "macros", "migrate"] }
```

The database file is located at `{app_data_dir}/omnivox.db`.

SQLite is opened in **WAL mode** for better concurrent read performance:
```sql
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
PRAGMA synchronous=NORMAL;
```

---

## Migration Strategy

Migrations are managed by `sqlx::migrate!()` and run automatically on app startup.

```
src-tauri/src/db/migrations/
├── 001_initial.sql
├── 002_add_settings.sql
└── 003_story_built_path.sql
```

Each migration is run exactly once. Sqlx tracks applied migrations in a `_sqlx_migrations` table.

---

## Schema

### `voice_profiles`

```sql
CREATE TABLE voice_profiles (
    id              TEXT PRIMARY KEY,           -- UUID v4
    title           TEXT NOT NULL,
    description     TEXT,
    language        TEXT NOT NULL,              -- e.g. "en", "zh", "auto"
    ref_audio_path  TEXT NOT NULL,              -- absolute path on disk
    ref_text        TEXT,                       -- transcript of ref audio
    instruct        TEXT,                       -- engine style instruction
    default_engine  TEXT NOT NULL DEFAULT 'omnivoice',
    created_at      TEXT NOT NULL,              -- ISO 8601
    updated_at      TEXT NOT NULL
);

CREATE INDEX idx_profiles_language ON voice_profiles(language);
```

---

### `generation_history`

```sql
CREATE TABLE generation_history (
    id               TEXT PRIMARY KEY,          -- UUID v4
    profile_id       TEXT,                      -- nullable (profile may be deleted)
    profile_snapshot TEXT NOT NULL,             -- JSON: copy of profile at generation time
    text             TEXT NOT NULL,
    language         TEXT NOT NULL,
    engine           TEXT NOT NULL DEFAULT 'omnivoice',
    status           TEXT NOT NULL DEFAULT 'pending',
    -- status: pending | running | completed | failed | cancelled
    output_path      TEXT,                      -- null until completed
    error_message    TEXT,
    duration_ms      INTEGER,
    created_at       TEXT NOT NULL,
    completed_at     TEXT,

    FOREIGN KEY (profile_id) REFERENCES voice_profiles(id) ON DELETE SET NULL
);

CREATE INDEX idx_generations_status    ON generation_history(status);
CREATE INDEX idx_generations_created   ON generation_history(created_at DESC);
CREATE INDEX idx_generations_profile   ON generation_history(profile_id);
CREATE INDEX idx_generations_language  ON generation_history(language);
```

**profile_snapshot JSON shape:**
```json
{
  "title": "My Voice",
  "language": "en",
  "ref_audio_path": "/path/to/audio.wav",
  "ref_text": "Hello.",
  "instruct": "Speak calmly.",
  "engine": "omnivoice"
}
```

---

### `stories`

```sql
CREATE TABLE stories (
    id               TEXT PRIMARY KEY,
    title            TEXT NOT NULL,
    description      TEXT,
    built_audio_path TEXT,                      -- null until "Build" is triggered
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL
);
```

---

### `story_clips`

```sql
CREATE TABLE story_clips (
    id             TEXT PRIMARY KEY,
    story_id       TEXT NOT NULL,
    generation_id  TEXT NOT NULL,
    position       INTEGER NOT NULL,            -- 0-indexed ordering
    gap_ms         INTEGER NOT NULL DEFAULT 0,  -- silence gap before this clip

    FOREIGN KEY (story_id)      REFERENCES stories(id)             ON DELETE CASCADE,
    FOREIGN KEY (generation_id) REFERENCES generation_history(id)  ON DELETE CASCADE,
    UNIQUE (story_id, position)
);

CREATE INDEX idx_story_clips_story    ON story_clips(story_id, position);
CREATE INDEX idx_story_clips_gen      ON story_clips(generation_id);
```

---

### `model_downloads`

```sql
CREATE TABLE model_downloads (
    id                TEXT PRIMARY KEY,         -- "omnivoice-base", "kokoro-82m", etc.
    engine            TEXT NOT NULL,
    model_type        TEXT NOT NULL,            -- "tts" | "stt" | "transcribe"
    local_path        TEXT,
    status            TEXT NOT NULL DEFAULT 'available',
    -- status: available | downloading | downloaded | error
    download_progress REAL,                     -- 0.0–1.0 while downloading
    downloaded_at     TEXT
);
```

---

### `app_settings`

```sql
CREATE TABLE app_settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL                         -- JSON value
);

-- Seed defaults
INSERT OR IGNORE INTO app_settings VALUES ('max_concurrent_jobs', '2');
INSERT OR IGNORE INTO app_settings VALUES ('default_engine', '"omnivoice"');
INSERT OR IGNORE INTO app_settings VALUES ('default_language', '"auto"');
INSERT OR IGNORE INTO app_settings VALUES ('audio_output_format', '"wav"');
INSERT OR IGNORE INTO app_settings VALUES ('theme', '"system"');
```

---

## Repository Pattern

Each entity has a corresponding `*_repo.rs` file under `src-tauri/src/db/repos/`.

```rust
// db/repos/profile_repo.rs
use sqlx::SqlitePool;
use crate::db::models::VoiceProfile;

pub async fn list(pool: &SqlitePool, language: Option<&str>) -> Result<Vec<VoiceProfile>> {
    let rows = sqlx::query_as!(
        VoiceProfile,
        r#"SELECT * FROM voice_profiles
           WHERE ($1 IS NULL OR language = $1)
           ORDER BY created_at DESC"#,
        language
    )
    .fetch_all(pool)
    .await?;
    Ok(rows)
}

pub async fn create(pool: &SqlitePool, profile: &NewVoiceProfile) -> Result<VoiceProfile> {
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    sqlx::query!(
        r#"INSERT INTO voice_profiles
           (id, title, description, language, ref_audio_path, ref_text, instruct, default_engine, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"#,
        id, profile.title, profile.description, profile.language,
        profile.ref_audio_path, profile.ref_text, profile.instruct,
        profile.default_engine, now, now
    )
    .execute(pool)
    .await?;
    get(pool, &id).await
}
```

---

## Rust Model Structs

```rust
// db/models.rs
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct VoiceProfile {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub language: String,
    pub ref_audio_path: String,
    pub ref_text: Option<String>,
    pub instruct: Option<String>,
    pub default_engine: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct GenerationHistory {
    pub id: String,
    pub profile_id: Option<String>,
    pub profile_snapshot: String,  // JSON string
    pub text: String,
    pub language: String,
    pub engine: String,
    pub status: String,
    pub output_path: Option<String>,
    pub error_message: Option<String>,
    pub duration_ms: Option<i64>,
    pub created_at: String,
    pub completed_at: Option<String>,
}
```

---

## Performance Notes

- SQLite WAL mode is set at connection time via `PRAGMA journal_mode=WAL`
- `sqlx::SqlitePool` with `max_connections = 5` is sufficient for this workload
- `generation_history` is the most queried table; indexes on `status` and `created_at` cover all common query patterns
- `profile_snapshot` JSON is stored as TEXT; no JSON column functions needed (Rust handles deserialization)
- SQLite `INTEGER` is used for `duration_ms` and `gap_ms` (milliseconds fit in 32-bit int for any reasonable audio)
