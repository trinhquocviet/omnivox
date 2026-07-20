# Database Architecture

OmniVox uses **SQLite** via `sqlx` in the Rust backend. The database file is stored in the application's local data directory:
- **macOS**: `~/Library/Application Support/com.omnivox.app/database.sqlite`
- **Windows**: `C:\Users\<User>\AppData\Local\com.omnivox.app\database.sqlite`
- **Linux**: `~/.local/share/com.omnivox.app/database.sqlite`

## Schema Overview

### `audio_profiles`

```sql
CREATE TABLE audio_profiles (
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

CREATE INDEX idx_profiles_language ON audio_profiles(language);
```

---

### `models`

```sql
CREATE TABLE models (
    id                TEXT PRIMARY KEY,
    name              TEXT NOT NULL,
    description       TEXT,
    hf_link           TEXT NOT NULL UNIQUE,
    created_at        TEXT NOT NULL,
    is_locked         INTEGER NOT NULL DEFAULT 0,
    status            TEXT NOT NULL DEFAULT 'not_downloaded',
    download_progress REAL,
    local_path        TEXT,
    downloaded_at     TEXT
);
```

---

### `generations`

```sql
CREATE TABLE generations (
    id                  TEXT PRIMARY KEY,
    profile_snapshot    TEXT NOT NULL,          -- JSON snapshot of profile at generation time
    model_snapshot      TEXT NOT NULL,          -- JSON snapshot of model at generation time
    additional_settings TEXT,                   -- JSON additional TTS settings
    status              TEXT NOT NULL DEFAULT 'pending',
    error_message       TEXT,
    duration_ms         INTEGER,
    created_at          TEXT NOT NULL,
    completed_at        TEXT
);

CREATE INDEX idx_generations_status ON generations(status);
```

**model_snapshot JSON shape:**
```json
{
  "id": "omnivoice",
  "name": "OmniVoice",
  "description": "OmniVoice is a massively multilingual zero-shot text-to-speech (TTS) model...",
  "hfLink": "k2-fsa/OmniVoice",
  "isLocked": true,
  "status": "available",
  "localPath": "/path/to/model",
  "downloadedAt": "..."
}
```

---

### `audio_syntheses`

```sql
CREATE TABLE audio_syntheses (
    id              TEXT PRIMARY KEY,
    generation_id   TEXT NOT NULL,
    output_path     TEXT NOT NULL,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    name            TEXT,
    text            TEXT NOT NULL,
    language        TEXT NOT NULL,
    status          TEXT NOT NULL,
    profile_id      TEXT,
    FOREIGN KEY (generation_id) REFERENCES generations(id) ON DELETE CASCADE,
    FOREIGN KEY (profile_id)    REFERENCES audio_profiles(id) ON DELETE SET NULL
);

CREATE INDEX idx_audio_syntheses_generation ON audio_syntheses(generation_id);
CREATE INDEX idx_audio_syntheses_profile    ON audio_syntheses(profile_id);
```

---

### `stories`

```sql
CREATE TABLE stories (
    id               TEXT PRIMARY KEY,
    title            TEXT NOT NULL,
    description      TEXT,
    built_audio_path TEXT,                     -- null until "Build" is triggered
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL
);
```

---

### `story_clips`

```sql
CREATE TABLE story_clips (
    id                 TEXT PRIMARY KEY,
    story_id           TEXT NOT NULL,
    audio_synthesis_id TEXT NOT NULL,
    position           INTEGER NOT NULL,
    gap_ms             INTEGER NOT NULL DEFAULT 0,
    trim_start_ms      INTEGER NOT NULL DEFAULT 0,
    trim_end_ms        INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (story_id)           REFERENCES stories(id)           ON DELETE CASCADE,
    FOREIGN KEY (audio_synthesis_id) REFERENCES audio_syntheses(id)   ON DELETE CASCADE,
    UNIQUE (story_id, position)
);

CREATE INDEX idx_story_clips_story ON story_clips(story_id, position);
CREATE INDEX idx_story_clips_audio ON story_clips(audio_synthesis_id);
```

---

### `story_resources`

```sql
CREATE TABLE story_resources (
    id                 TEXT PRIMARY KEY,
    story_id           TEXT NOT NULL,
    audio_synthesis_id TEXT NOT NULL,
    name               TEXT NOT NULL,
    created_at         TEXT NOT NULL,
    FOREIGN KEY (story_id)           REFERENCES stories(id)           ON DELETE CASCADE,
    FOREIGN KEY (audio_synthesis_id) REFERENCES audio_syntheses(id)   ON DELETE CASCADE,
    UNIQUE (story_id, audio_synthesis_id)
);
```

---

### `app_settings`

```sql
CREATE TABLE app_settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL                        -- JSON value
);

-- Seed defaults
INSERT OR IGNORE INTO app_settings (key, value) VALUES
    ('max_concurrent_jobs', '2'),
    ('default_engine',      '"omnivoice"'),
    ('default_language',    '"auto"'),
    ('audio_output_format', '"wav"'),
    ('theme',               '"system"');
```

---

## Repository Pattern

Each entity has a corresponding `*_repo.rs` file under `src-tauri/src/db/repos/`.

---

## Rust Model Structs

```rust
// db/models.rs
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct AudioProfile {
    pub id: String,
    #[serde(rename = "name")]
    pub title: String,
    pub description: Option<String>,
    pub language: String,
    pub ref_audio_path: String,
    pub ref_text: Option<String>,
    pub instruct: Option<String>,
    #[serde(rename = "engine")]
    pub default_engine: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Generation {
    pub id: String,
    pub profile_snapshot: String,
    pub model_snapshot: String,
    pub additional_settings: Option<String>,
    pub status: String,
    pub error_message: Option<String>,
    pub duration_ms: Option<i64>,
    pub created_at: String,
    pub completed_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct AudioSynthesis {
    pub id: String,
    pub generation_id: String,
    pub output_path: String,
    pub created_at: String,
    pub updated_at: String,
    pub name: Option<String>,
    pub text: String,
    pub language: String,
    pub status: String,
    pub profile_id: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewGenerationJob {
    pub profile_id: Option<String>,
    pub text: String,
    pub language: String,
    pub model_id: Option<String>,
    // The following fields can override profile settings if provided
    pub instruct: Option<String>,
    pub ref_audio: Option<String>,
    pub ref_text: Option<String>,
    pub additional_settings: Option<AdditionalSettings>,
    pub story_id: Option<String>,
    pub name: Option<String>,
}
```

---

## Performance Notes

- SQLite WAL mode is set at connection time via `PRAGMA journal_mode=WAL`
- `sqlx::SqlitePool` with `max_connections = 5` is sufficient for this workload
- `generations` is a heavily used table; index on `status` covers status tracking updates
- `model_snapshot` and `profile_snapshot` JSON is stored as TEXT; no JSON column functions needed (Rust handles deserialization)
- SQLite `INTEGER` is used for `duration_ms` and `gap_ms` (milliseconds fit in 32-bit int for any reasonable audio)
