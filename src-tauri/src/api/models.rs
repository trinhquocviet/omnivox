use crate::api::AppState;
use futures_util::StreamExt;
use poem::web::sse::SSE;
use poem::{
    delete, get, handler, post,
    web::{sse::Event, Data, Path as PoemPath},
    Route,
};
use serde::{Deserialize, Serialize};
use sqlx::Row;
use tokio_stream::wrappers::BroadcastStream;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelFeature {
    pub id: String,
    pub label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelConfig {
    pub id: String,
    pub name: String,
    pub repo_id: Option<String>,
    pub engine_type: Option<String>,
    pub size: String,
    pub project_url: String,
    pub features: Vec<ModelFeature>,
    pub status: Option<String>,
    pub download_progress: Option<f64>,
    pub is_loaded: Option<bool>,
    pub download_path: Option<String>,
    pub introduction: String,
    pub is_custom: Option<bool>,
}

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadEvent {
    pub id: String,
    pub progress: f64,
    pub status: String,
    pub local_path: Option<String>,
}

#[handler]
async fn check_update(
    state: Data<&AppState>,
    PoemPath(id): PoemPath<String>,
) -> poem::Result<poem::web::Json<serde_json::Value>> {
    let model = get_model_by_id(&state.pool, &id)
        .await
        .map_err(|e| poem::Error::from_string(e.to_string(), poem::http::StatusCode::INTERNAL_SERVER_ERROR))?
        .ok_or_else(|| poem::Error::from_status(poem::http::StatusCode::NOT_FOUND))?;

    let repo_id = model.repo_id.clone().unwrap_or_default();

    let has_update = crate::services::model_service::ModelService::check_updates(&repo_id)
        .await
        .map_err(|e| poem::Error::from_string(e.to_string(), poem::http::StatusCode::INTERNAL_SERVER_ERROR))?;

    Ok(poem::web::Json(serde_json::json!({
        "has_update": has_update
    })))
}

#[handler]
async fn sidecar_status(
    state: Data<&AppState>,
) -> poem::Result<poem::web::Json<serde_json::Value>> {
    let client = reqwest::Client::new();
    let sidecar_port = state.config.ports.sidecar;
    let url = format!("http://127.0.0.1:{}/status", sidecar_port);
    
    match client.get(&url).send().await {
        Ok(res) => {
            if let Ok(json) = res.json::<serde_json::Value>().await {
                Ok(poem::web::Json(json))
            } else {
                Err(poem::Error::from_string("Invalid sidecar response", poem::http::StatusCode::BAD_GATEWAY))
            }
        }
        Err(e) => Err(poem::Error::from_string(e.to_string(), poem::http::StatusCode::BAD_GATEWAY)),
    }
}


pub fn router() -> Route {
    Route::new()
        .at("/", get(list_models))
        .at("/events", get(model_events))
        .at("/sidecar/status", get(sidecar_status))
        .at(
            "/:id/download",
            post(download_model).delete(cancel_download),
        )
        .at("/:id/load", post(load_model))
        .at("/:id/unload", post(unload_model))
        .at("/:id", delete(delete_model))
        .at("/:id/check_update", get(check_update))
}

fn get_hf_model_size(repo_path: &std::path::Path) -> std::io::Result<u64> {
    let blobs_dir = repo_path.join("blobs");
    let mut size = 0;
    
    if !blobs_dir.exists() || !blobs_dir.is_dir() {
        return Ok(0);
    }

    for entry in std::fs::read_dir(blobs_dir)? {
        let meta = entry?.metadata()?;
        if meta.is_file() {
            size += meta.len();
        }
    }
    
    Ok(size)
}

fn format_size(size_in_bytes: u64) -> String {
    let gb = size_in_bytes as f64 / 1_000_000_000.0;
    if gb >= 1.0 {
        format!("{:.2} GB", gb)
    } else {
        let mb = size_in_bytes as f64 / 1_000_000.0;
        format!("{:.2} MB", mb)
    }
}

fn get_hf_cache_path(repo_id: &str) -> std::path::PathBuf {
    let cache = hf_hub::Cache::default();
    let safe_repo_id = repo_id.replace("/", "--");
    cache.path().join(format!("models--{}", safe_repo_id))
}

async fn sync_local_model_cache(config: &mut ModelConfig, pool: &sqlx::SqlitePool, active_model: Option<&str>) {
    let repo_id = match &config.repo_id {
        Some(id) => id,
        None => return,
    };

    let local_path = get_hf_cache_path(repo_id);

    if !local_path.exists() {
        return;
    }

    let local_path_str = local_path.to_string_lossy().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    if let Err(e) = sqlx::query(
        "UPDATE models SET status = 'downloaded', download_progress = 1.0, local_path = ?, downloaded_at = ? WHERE id = ?"
    )
    .bind(&local_path_str)
    .bind(now)
    .bind(&config.id)
    .execute(pool)
    .await {
        log::error!("Failed to update model status in DB for {}: {}", config.id, e);
    }

    config.status = Some("downloaded".to_string());
    config.download_progress = Some(1.0);
    config.download_path = Some(local_path_str);
    
    if let Ok(bytes) = get_hf_model_size(&local_path) {
        config.size = format_size(bytes);
    }

    let is_active = active_model == Some(config.id.as_str());
    config.is_loaded = Some(is_active);
}

fn map_model_record(r: &sqlx::sqlite::SqliteRow) -> ModelConfig {
    let default_engine_features = vec![
        ModelFeature {
            id: "tts".to_string(),
            label: "TTS".to_string(),
        },
        ModelFeature {
            id: "voice_clone".to_string(),
            label: "Voice Cloning".to_string(),
        },
    ];

    let hf_link: String = r.get("hf_link");
    let is_locked: i32 = r.get("is_locked");
    let project_url = format!("https://huggingface.co/{}", hf_link);

    ModelConfig {
        id: r.get("id"),
        name: r.get("name"),
        repo_id: Some(hf_link),
        engine_type: Some("omnivoice".to_string()),
        size: "Unknown".to_string(),
        project_url,
        features: default_engine_features,
        status: Some(r.get::<String, _>("status")),
        download_progress: r.get("download_progress"),
        is_loaded: Some(false),
        download_path: r.get("local_path"),
        introduction: r.get::<Option<String>, _>("description").unwrap_or_default(),
        is_custom: Some(is_locked == 0),
    }
}

pub async fn get_model_by_id(pool: &sqlx::SqlitePool, id: &str) -> Result<Option<ModelConfig>, sqlx::Error> {
    let record = sqlx::query("SELECT id, name, description, hf_link, is_locked, status, download_progress, local_path FROM models WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?;

    if let Some(r) = record {
        let active_model: Option<String> =
            sqlx::query("SELECT value FROM app_settings WHERE key = 'active_model'")
                .fetch_optional(pool)
                .await?
                .map(|r| r.get("value"));

        let mut config = map_model_record(&r);

        if config.status.as_deref() == Some("downloaded") {
            if let Some(ref path) = config.download_path {
                if let Ok(bytes) = get_hf_model_size(std::path::Path::new(path)) {
                    config.size = format_size(bytes);
                }
            }
            let is_active = active_model.as_deref() == Some(config.id.as_str());
            config.is_loaded = Some(is_active);
        } else if config.status.as_deref() != Some("downloading") {
            sync_local_model_cache(&mut config, pool, active_model.as_deref()).await;
        }

        Ok(Some(config))
    } else {
        Ok(None)
    }
}

pub async fn get_models_list(pool: &sqlx::SqlitePool) -> Vec<ModelConfig> {
    let custom_records = sqlx::query("SELECT id, name, description, hf_link, is_locked, status, download_progress, local_path FROM models")
        .fetch_all(pool)
        .await
        .unwrap_or_default();

    let active_model: Option<String> =
        sqlx::query("SELECT value FROM app_settings WHERE key = 'active_model'")
            .fetch_optional(pool)
            .await
            .unwrap_or_default()
            .map(|r| r.get("value"));
        
    let mut configs = Vec::new();
    for r in custom_records {
        let mut config = map_model_record(&r);

        if config.status.as_deref() == Some("downloaded") {
            if let Some(ref path) = config.download_path {
                if let Ok(bytes) = get_hf_model_size(std::path::Path::new(path)) {
                    config.size = format_size(bytes);
                }
            }
            let is_active = active_model.as_deref() == Some(config.id.as_str());
            config.is_loaded = Some(is_active);
        } else if config.status.as_deref() != Some("downloading") {
            sync_local_model_cache(&mut config, pool, active_model.as_deref()).await;
        }

        configs.push(config);
    }
    
    configs
}

#[handler]
async fn list_models(state: Data<&AppState>) -> poem::Result<poem::web::Json<serde_json::Value>> {
    let configs = get_models_list(&state.pool).await;
    Ok(poem::web::Json(serde_json::json!({
        "data": configs
    })))
}

#[handler]
async fn download_model(
    state: Data<&AppState>,
    PoemPath(id): PoemPath<String>,
) -> poem::Result<poem::web::Json<serde_json::Value>> {
    let model = get_model_by_id(&state.pool, &id)
        .await
        .map_err(|e| poem::Error::from_string(e.to_string(), poem::http::StatusCode::INTERNAL_SERVER_ERROR))?
        .ok_or_else(|| poem::Error::from_status(poem::http::StatusCode::NOT_FOUND))?;

    let repo_id = model
        .repo_id
        .clone()
        .ok_or_else(|| poem::Error::from_status(poem::http::StatusCode::BAD_REQUEST))?;

    // Insert or update status to downloading
    sqlx::query(
        r#"
        UPDATE models SET status = 'downloading', download_progress = 0.0 WHERE id = ?
        "#,
    )
    .bind(id.clone())
    .execute(&state.pool)
    .await
    .map_err(poem::error::InternalServerError)?;

    // Start background task
    let pool = state.pool.clone();
    let event_tx = state.event_tx.clone();

    tokio::spawn(async move {
        if let Err(e) =
            crate::services::downloader::download_model(id, repo_id, pool, event_tx).await
        {
            log::error!("Download failed: {}", e);
        }
    });

    Ok(poem::web::Json(serde_json::json!({
        "status": "downloading"
    })))
}

#[handler]
async fn cancel_download(
    state: Data<&AppState>,
    PoemPath(id): PoemPath<String>,
) -> poem::Result<poem::web::Json<serde_json::Value>> {
    if let Err(e) = sqlx::query("UPDATE models SET status = 'not_downloaded', download_progress = 0.0 WHERE id = ?")
        .bind(&id)
        .execute(&state.pool)
        .await {
        log::error!("Failed to cancel download in DB for {}: {}", id, e);
    }

    if let Err(e) = state.event_tx.send(DownloadEvent {
        id: id.clone(),
        progress: 0.0,
        status: "not_downloaded".to_string(),
        local_path: None,
    }) {
        log::error!("Failed to send download cancellation event for {}: {}", id, e);
    }

    Ok(poem::web::Json(serde_json::json!({
        "status": "cancelled"
    })))
}

#[handler]
async fn delete_model(
    state: Data<&AppState>,
    PoemPath(id): PoemPath<String>,
) -> poem::Result<poem::web::Json<serde_json::Value>> {
    let model = get_model_by_id(&state.pool, &id)
        .await
        .map_err(|e| poem::Error::from_string(e.to_string(), poem::http::StatusCode::INTERNAL_SERVER_ERROR))?
        .ok_or_else(|| poem::Error::from_status(poem::http::StatusCode::NOT_FOUND))?;

    let repo_id = model.repo_id.clone().unwrap_or_default();

    crate::services::model_service::ModelService::delete_model(
        &id,
        &repo_id,
        state.config.ports.sidecar,
        &state.pool,
    )
    .await
    .map_err(|e| poem::Error::from_string(e.to_string(), poem::http::StatusCode::INTERNAL_SERVER_ERROR))?;

    if let Err(e) = state.event_tx.send(DownloadEvent {
        id: id.clone(),
        progress: 0.0,
        status: "not_downloaded".to_string(),
        local_path: None,
    }) {
        log::error!("Failed to send model deletion event for {}: {}", id, e);
    }

    Ok(poem::web::Json(serde_json::json!({
        "status": "deleted"
    })))
}

#[handler]
async fn load_model(
    state: Data<&AppState>,
    PoemPath(id): PoemPath<String>,
) -> poem::Result<poem::web::Json<serde_json::Value>> {
    let sidecar_port = state.config.ports.sidecar;
    crate::services::model_service::ModelService::load_model(&id, sidecar_port)
        .await
        .map_err(|e| poem::Error::from_string(e.to_string(), poem::http::StatusCode::INTERNAL_SERVER_ERROR))?;

    if let Err(e) = sqlx::query("INSERT INTO app_settings (key, value) VALUES ('active_model', ?) ON CONFLICT(key) DO UPDATE SET value = ?")
        .bind(&id)
        .bind(&id)
        .execute(&state.pool)
        .await {
        log::error!("Failed to update active_model setting for {}: {}", id, e);
    }

    Ok(poem::web::Json(serde_json::json!({
        "status": "loaded"
    })))
}

#[handler]
async fn unload_model(
    state: Data<&AppState>,
    PoemPath(id): PoemPath<String>,
) -> poem::Result<poem::web::Json<serde_json::Value>> {
    let sidecar_port = state.config.ports.sidecar;
    crate::services::model_service::ModelService::unload_model(&id, sidecar_port)
        .await
        .map_err(|e| poem::Error::from_string(e.to_string(), poem::http::StatusCode::INTERNAL_SERVER_ERROR))?;

    if let Err(e) = sqlx::query("DELETE FROM app_settings WHERE key = 'active_model' AND value = ?")
        .bind(&id)
        .execute(&state.pool)
        .await {
        log::error!("Failed to delete active_model setting for {}: {}", id, e);
    }

    Ok(poem::web::Json(serde_json::json!({
        "status": "unloaded"
    })))
}

#[handler]
async fn model_events(state: Data<&AppState>) -> SSE {
    let rx = state.event_tx.subscribe();
    let stream = BroadcastStream::new(rx).filter_map(|msg| async move {
        match msg {
            Ok(event) => {
                match serde_json::to_string(&event) {
                    Ok(data) => Some(Event::message(data).event_type("model_progress")),
                    Err(e) => {
                        log::error!("Failed to serialize model event: {}", e);
                        None
                    }
                }
            }
            Err(_) => None,
        }
    });

    SSE::new(stream).keep_alive(std::time::Duration::from_secs(15))
}
