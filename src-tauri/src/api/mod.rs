pub mod audio;
pub mod models;

use poem::{get, EndpointExt, Route};
use sqlx::SqlitePool;
use tauri::AppHandle;
use tokio::sync::broadcast;

#[derive(Clone)]
pub struct AppState {
    pub pool: SqlitePool,
    pub event_tx: broadcast::Sender<models::DownloadEvent>,
    pub app_handle: AppHandle,
    pub voice_queue: crate::services::voice_service::QueueHandle,
    pub sidecar_handle: crate::services::voice_service::SidecarHandle,
    pub config: crate::OmnivoxConfig,
}

pub fn setup_router(state: AppState) -> impl poem::Endpoint {
    Route::new()
        .at("/api/v1/health", get(health_check))
        .nest("/api/v1/models", models::router())
        .nest("/api/v1/audio", audio::router())
        .with(poem::middleware::Cors::new())
        .data(state)
}

#[poem::handler]
async fn health_check() -> &'static str {
    "OK"
}
