use crate::api::AppState;
use serde::Serialize;
use sqlx::Row;
use tauri::{AppHandle, Emitter, State};

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct EngineStatus {
    pub id: String,
    pub status: String,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct JobStatus {
    pub id: String,
    pub job_type: String,
    pub description: String,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AppStatus {
    pub engines: Vec<EngineStatus>,
    pub active_jobs: Vec<JobStatus>,
}

#[derive(Debug, Serialize, Clone, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum SidecarState {
    Starting,
    Running,
    Stopped,
    Error,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct SidecarStatus {
    pub id: String,
    pub name: String,
    pub status: SidecarState,
    pub port: Option<u16>,
}


#[derive(Debug, Serialize, Clone)]
#[serde(tag = "type", content = "payload")]
pub enum StatusEvent {
    JobStarted(JobStatus),
    JobProgress { id: String, progress: f32 },
    JobCompleted { id: String },
    JobFailed { id: String, error: String },
    EngineStatusChanged(EngineStatus),
}

pub(crate) async fn fetch_sidecar_status(port: u16) -> Option<serde_json::Value> {
    let client = reqwest::Client::new();
    client
        .get(&format!("http://127.0.0.1:{}/status", port))
        .send()
        .await
        .ok()?
        .json::<serde_json::Value>()
        .await
        .ok()
}

#[tauri::command]
pub async fn get_app_status(state: State<'_, AppState>) -> Result<AppStatus, String> {
    let rows =
        sqlx::query("SELECT g.id, a.text, a.language FROM generations g JOIN audio_syntheses a ON g.id = a.generation_id WHERE g.status = 'running'")
            .fetch_all(&state.pool)
            .await
            .map_err(|e| e.to_string())?;

    let active_jobs = rows
        .into_iter()
        .map(|row| {
            let text: String = row.get("text");
            JobStatus {
                id: row.get("id"),
                job_type: "generation".to_string(),
                description: format!(
                    "Generating: {}",
                    if text.chars().count() > 30 {
                        format!("{}...", text.chars().take(30).collect::<String>())
                    } else {
                        text
                    }
                ),
            }
        })
        .collect();

    let mut omnivoice_status = "not_downloaded".to_string(); // default if model isn't local

    let sidecar_port = state.config.ports.sidecar;
    if let Some(json) = fetch_sidecar_status(sidecar_port).await {
        if let Some(status) = json.get("status").and_then(|s| s.as_str()) {
            omnivoice_status = status.to_string();
        }
    }

    let engines = vec![EngineStatus {
        id: "omnivoice".to_string(),
        status: omnivoice_status,
    }];

    Ok(AppStatus {
        engines,
        active_jobs,
    })
}

pub fn emit_status_event(app_handle: &AppHandle, event: StatusEvent) {
    let _ = app_handle.emit("app_status", event);
}

#[tauri::command]
pub async fn load_omnivoice(
    app_handle: AppHandle,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let sidecar_port = state.config.ports.sidecar;
    
    match crate::services::model_service::ModelService::load_model("omnivoice", sidecar_port).await {
        Ok(_) => {
            emit_status_event(
                &app_handle,
                StatusEvent::EngineStatusChanged(EngineStatus {
                    id: "omnivoice".to_string(),
                    status: "loaded".to_string(),
                }),
            );
            Ok(())
        }
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub async fn unload_omnivoice(
    app_handle: AppHandle,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let sidecar_port = state.config.ports.sidecar;
    
    match crate::services::model_service::ModelService::unload_model("omnivoice", sidecar_port).await {
        Ok(_) => {
            emit_status_event(
                &app_handle,
                StatusEvent::EngineStatusChanged(EngineStatus {
                    id: "omnivoice".to_string(),
                    status: "ready".to_string(),
                }),
            );
            Ok(())
        }
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub async fn get_sidecar_status(state: State<'_, AppState>) -> Result<Vec<SidecarStatus>, String> {
    let sidecar_port = state.config.ports.sidecar;
    let mut status = SidecarState::Stopped;
    let mut port = None;
    
    if fetch_sidecar_status(sidecar_port).await.is_some() {
        status = SidecarState::Running;
        port = Some(sidecar_port);
    } else if let Ok(lock) = state.sidecar_handle.lock() {
        if lock.is_some() {
            status = SidecarState::Starting;
            port = Some(sidecar_port);
        }
    }
    
    Ok(vec![SidecarStatus {
        id: "omnivoice".to_string(),
        name: "OmniVoice".to_string(),
        status,
        port,
    }])
}

#[tauri::command]
pub async fn get_models(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    let configs = crate::api::models::get_models_list(&state.pool).await;
    Ok(serde_json::json!({
        "data": configs
    }))
}
