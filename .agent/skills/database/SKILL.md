# Agent Skill: Database (SQLite + sqlx)

> Patterns for working with the SQLite database layer in OmniVox.

---

## Setup

```toml
# Cargo.toml
sqlx = { version = "0.8", features = ["sqlite", "runtime-tokio", "macros", "migrate"] }
```

The database is initialized in `src-tauri/src/db/pool.rs`:

```rust
use sqlx::{SqlitePool, sqlite::SqliteConnectOptions};
use std::str::FromStr;

pub async fn init(db_path: &std::path::Path) -> anyhow::Result<SqlitePool> {
    let options = SqliteConnectOptions::from_str(&format!("sqlite://{}", db_path.display()))?
        .create_if_missing(true)
        .journal_mode(sqlx::sqlite::SqliteJournalMode::Wal)
        .synchronous(sqlx::sqlite::SqliteSynchronous::Normal)
        .foreign_keys(true);

    let pool = SqlitePool::connect_with(options).await?;

    // Run migrations
    sqlx::migrate!("./src/db/migrations").run(&pool).await?;

    Ok(pool)
}
```

---

## Migration Files

Naming convention: `NNN_description.sql` (e.g., `001_initial.sql`)

```sql
-- 001_initial.sql
CREATE TABLE voice_profiles (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    description     TEXT,
    language        TEXT NOT NULL,
    ref_audio_path  TEXT NOT NULL,
    ref_text        TEXT,
    instruct        TEXT,
    default_engine  TEXT NOT NULL DEFAULT 'omnivoice',
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL
);

-- Always add indexes for common query patterns
CREATE INDEX idx_profiles_language ON voice_profiles(language);
```

**Never** edit an already-applied migration. Always create a new one.

---

## Repository Pattern

```rust
// db/repos/profile_repo.rs
use sqlx::SqlitePool;
use crate::db::models::{VoiceProfile, NewVoiceProfile};
use uuid::Uuid;
use chrono::Utc;

pub async fn list(
    pool: &SqlitePool,
    language: Option<&str>,
) -> Result<Vec<VoiceProfile>, sqlx::Error> {
    sqlx::query_as!(
        VoiceProfile,
        r#"SELECT id, title, description, language, ref_audio_path,
                  ref_text, instruct, default_engine, created_at, updated_at
           FROM voice_profiles
           WHERE ($1 IS NULL OR language = $1)
           ORDER BY created_at DESC"#,
        language
    )
    .fetch_all(pool)
    .await
}

pub async fn get(pool: &SqlitePool, id: &str) -> Result<Option<VoiceProfile>, sqlx::Error> {
    sqlx::query_as!(
        VoiceProfile,
        "SELECT * FROM voice_profiles WHERE id = ?",
        id
    )
    .fetch_optional(pool)
    .await
}

pub async fn create(pool: &SqlitePool, req: &NewVoiceProfile) -> Result<VoiceProfile, sqlx::Error> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    sqlx::query!(
        r#"INSERT INTO voice_profiles
           (id, title, description, language, ref_audio_path, ref_text, instruct, default_engine, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"#,
        id, req.title, req.description, req.language, req.ref_audio_path,
        req.ref_text, req.instruct, req.default_engine, now, now
    )
    .execute(pool)
    .await?;

    get(pool, &id).await.map(|opt| opt.expect("just inserted"))
}

pub async fn update(pool: &SqlitePool, id: &str, req: &UpdateProfileRequest) -> Result<VoiceProfile, sqlx::Error> {
    let now = Utc::now().to_rfc3339();
    sqlx::query!(
        r#"UPDATE voice_profiles SET
            title = COALESCE(?, title),
            description = COALESCE(?, description),
            language = COALESCE(?, language),
            ref_audio_path = COALESCE(?, ref_audio_path),
            ref_text = COALESCE(?, ref_text),
            instruct = COALESCE(?, instruct),
            default_engine = COALESCE(?, default_engine),
            updated_at = ?
           WHERE id = ?"#,
        req.title, req.description, req.language, req.ref_audio_path,
        req.ref_text, req.instruct, req.default_engine, now, id
    )
    .execute(pool)
    .await?;
    get(pool, id).await.map(|opt| opt.expect("should exist"))
}

pub async fn delete(pool: &SqlitePool, id: &str) -> Result<bool, sqlx::Error> {
    let result = sqlx::query!("DELETE FROM voice_profiles WHERE id = ?", id)
        .execute(pool)
        .await?;
    Ok(result.rows_affected() > 0)
}
```

---

## Working with JSON Columns

The `profile_snapshot` field in `generation_history` is stored as a JSON string.

```rust
// Serialize to JSON string before insert
let snapshot_json = serde_json::to_string(&snapshot)
    .map_err(|e| sqlx::Error::Encode(Box::new(e)))?;

// Deserialize after fetch
let snapshot: ProfileSnapshot = serde_json::from_str(&row.profile_snapshot)
    .map_err(|e| sqlx::Error::Decode(Box::new(e)))?;
```

---

## Transactions

Use transactions for operations that modify multiple tables:

```rust
// Story clip reorder — must update all positions atomically
pub async fn reorder_clips(
    pool: &SqlitePool,
    story_id: &str,
    clips: Vec<ClipPosition>,
) -> Result<(), sqlx::Error> {
    let mut tx = pool.begin().await?;

    for clip in &clips {
        sqlx::query!(
            "UPDATE story_clips SET position = ?, gap_ms = ? WHERE id = ? AND story_id = ?",
            clip.position, clip.gap_ms, clip.id, story_id
        )
        .execute(&mut *tx)
        .await?;
    }

    tx.commit().await
}
```

---

## Common Query Patterns

### Pagination

```rust
pub async fn list_paginated(
    pool: &SqlitePool,
    page: i64,
    per_page: i64,
    status: Option<&str>,
) -> Result<(Vec<GenerationHistory>, i64), sqlx::Error> {
    let offset = (page - 1) * per_page;

    let rows = sqlx::query_as!(
        GenerationHistory,
        r#"SELECT * FROM generation_history
           WHERE ($1 IS NULL OR status = $1)
           ORDER BY created_at DESC
           LIMIT ? OFFSET ?"#,
        status, per_page, offset
    )
    .fetch_all(pool)
    .await?;

    let total: i64 = sqlx::query_scalar!(
        "SELECT COUNT(*) FROM generation_history WHERE ($1 IS NULL OR status = $1)",
        status
    )
    .fetch_one(pool)
    .await?;

    Ok((rows, total))
}
```

### Bulk Delete

```rust
// Delete completed generations older than 30 days
pub async fn delete_old_completed(pool: &SqlitePool) -> Result<Vec<String>, sqlx::Error> {
    let cutoff = (Utc::now() - chrono::Duration::days(30)).to_rfc3339();
    let deleted = sqlx::query!(
        r#"DELETE FROM generation_history
           WHERE status = 'completed' AND created_at < ?
           RETURNING id, output_path"#,
        cutoff
    )
    .fetch_all(pool)
    .await?;

    Ok(deleted.iter().filter_map(|r| r.output_path.clone()).collect())
}
```

---

## AppState Setup

```rust
// main.rs
use sqlx::SqlitePool;

pub struct AppState {
    pub db: SqlitePool,
    pub voice_queue: QueueHandle,
    // add other shared state here
}
```

Pass to Poem handlers via `Data<&AppState>`:
```rust
#[handler]
async fn my_handler(state: Data<&AppState>) -> ... {
    let results = profile_repo::list(&state.db, None).await?;
}
```

Pass to Tauri commands via `State<'_, AppState>`:
```rust
#[tauri::command]
async fn my_command(state: State<'_, AppState>) -> ... {
    let results = profile_repo::list(&state.db, None).await?;
}
```

---

## Testing

Use `sqlx::test` for isolated test databases:

```rust
#[cfg(test)]
mod tests {
    use sqlx::SqlitePool;
    use super::*;

    #[sqlx::test]
    async fn test_create_profile(pool: SqlitePool) {
        let req = NewVoiceProfile {
            title: "Test".into(),
            language: "en".into(),
            ref_audio_path: "/tmp/test.wav".into(),
            default_engine: "omnivoice".into(),
            ..Default::default()
        };
        let profile = create(&pool, &req).await.unwrap();
        assert_eq!(profile.title, "Test");
        assert_eq!(profile.language, "en");
    }
}
```

The `#[sqlx::test]` macro creates a fresh, isolated in-memory SQLite database for each test and runs migrations automatically.
