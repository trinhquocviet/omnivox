use serde::Serialize;
use sqlx::SqlitePool;

#[derive(Debug, Serialize, Clone)]
pub struct EngineStatus {
    pub id: String,
    pub status: String, // "ready", "downloading", "not_downloaded", "error"
}

// We will fetch the actual status from the model_downloads table, but since we are using static shared/data,
// we just need to return the status overlaid on the known engines.
// Actually, for simplicity and since we moved engines.json to frontend, the backend command just returns
// the status of the engines. Or better yet, we just emit status events and let frontend merge them.
