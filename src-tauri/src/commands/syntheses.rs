use crate::api::AppState;
use crate::db::models::NewGenerationJob;
use crate::db::repos::{synthesis_repo, profile_repo};
use crate::services::voice_service::GenerationJob;
use tauri::{AppHandle, State};

use crate::db::models::{Generation, PaginatedResponse};
use tracing::{error, info};

#[tauri::command]
pub async fn get_generations(
    cursor: Option<String>,
    limit: Option<i32>,
    state: State<'_, AppState>,
) -> Result<PaginatedResponse<Generation>, String> {
    let limit_val = limit.unwrap_or(12) as usize;
    let mut generations = synthesis_repo::list_generations(&state.pool, cursor, limit)
        .await
        .map_err(|e| e.to_string())?;

    let has_more = generations.len() > limit_val;
    if has_more {
        generations.pop();
    }

    let next_cursor = if has_more {
        generations.last().map(|g| g.created_at.clone())
    } else {
        None
    };

    Ok(PaginatedResponse {
        items: generations,
        next_cursor,
        has_more,
    })
}

#[tauri::command]
pub async fn get_audio_syntheses(
    cursor: Option<String>,
    limit: Option<i32>,
    state: State<'_, AppState>,
) -> Result<PaginatedResponse<crate::db::models::AudioSynthesisResponse>, String> {
    let limit_val = limit.unwrap_or(12) as usize;
    let mut audios = synthesis_repo::list_audio_syntheses(&state.pool, cursor, limit)
        .await
        .map_err(|e| e.to_string())?;

    let has_more = audios.len() > limit_val;
    if has_more {
        audios.pop();
    }

    let next_cursor = if has_more {
        audios.last().map(|g| g.audio_synthesis.created_at.clone())
    } else {
        None
    };

    Ok(PaginatedResponse {
        items: audios,
        next_cursor,
        has_more,
    })
}

// Wrapper for backward compatibility if the frontend calls `get_generation_history` or `get_audio_syntheses_alias`
#[tauri::command(rename = "get_audio_syntheses_alias")]
pub async fn get_audio_syntheses_alias(
    cursor: Option<String>,
    limit: Option<i32>,
    state: State<'_, AppState>,
) -> Result<PaginatedResponse<crate::db::models::AudioSynthesisResponse>, String> {
    get_audio_syntheses(cursor, limit, state).await
}

async fn build_profile_snapshot(
    pool: &sqlx::SqlitePool,
    profile_id: Option<&String>,
) -> String {
    if let Some(pid) = profile_id {
        if let Ok(Some(profile)) = profile_repo::get(pool, pid).await {
            return serde_json::to_string(&profile).unwrap_or_else(|_| "{}".to_string());
        }
    }
    "{}".to_string()
}

async fn save_story_resource(
    pool: &sqlx::SqlitePool,
    audio_synthesis_id: &str,
    story_id: &str,
    name: &str,
) -> Result<(), String> {
    let new_resource = crate::db::models::NewStoryResource {
        audio_synthesis_id: audio_synthesis_id.to_string(),
        name: name.to_string(),
    };
    crate::db::repos::story_repo::add_story_resource(pool, story_id, &new_resource)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn create_audio_synthesis(
    payload: NewGenerationJob,
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    if let Err(e) = payload.validate() {
        return Err(e);
    }

    let id = uuid::Uuid::new_v4().to_string();

    let profile_snapshot = 
        build_profile_snapshot(&state.pool, payload.profile_id.as_ref()).await;

    let model_id = payload.model_id.clone().unwrap_or_else(|| "omnivoice".to_string());
    let model_snapshot = crate::api::models::get_model_by_id(&state.pool, &model_id)
        .await
        .ok()
        .flatten()
        .and_then(|m| serde_json::to_string(&m).ok())
        .unwrap_or_else(|| format!("{{\"modelId\":\"{}\"}}", model_id));

    let additional_settings_json = payload
        .additional_settings
        .as_ref()
        .and_then(|s| serde_json::to_string(s).ok());

    let _generation = synthesis_repo::create_generation(
        &state.pool,
        &id,
        payload.profile_id.as_deref(),
        &profile_snapshot,
        &payload.text,
        &payload.language,
        &model_snapshot,
        additional_settings_json.as_deref(),
        payload.name.as_deref(),
    )
    .await
    .map_err(|e| e.to_string())?;

    let audio_synthesis = synthesis_repo::get_audio_synthesis(&state.pool, &format!("{}-audio", id))
        .await
        .map_err(|e| e.to_string())?;

    if let (Some(story_id), Some(name)) = (&payload.story_id, &payload.name) {
        save_story_resource(&state.pool, &audio_synthesis.audio_synthesis.id, story_id, name).await?;
    }

    let job = GenerationJob {
        id: id.clone(),
        profile_id: payload.profile_id,
        text: payload.text,
        language: payload.language,
        model_id,
        instruct: payload.instruct,
        ref_audio: payload.ref_audio,
        ref_text: payload.ref_text,
        additional_settings: payload.additional_settings.unwrap_or_default(),
    };

    state.voice_queue.sender.send(job).await.map_err(|e| {
        error!("Failed to queue generation task: {}", e);
        e.to_string()
    })?;

    Ok(serde_json::json!({
        "message": "Queued",
        "data": audio_synthesis
    }))
}

#[tauri::command]
pub async fn regenerate_audio_synthesis(
    id: String,
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    let old_syn = synthesis_repo::get_audio_synthesis(&state.pool, &id).await
        .map_err(|e| e.to_string())?;
        
    let new_gen_id = uuid::Uuid::new_v4().to_string();

    let _generation = synthesis_repo::regenerate_synthesis(
        &state.pool,
        &new_gen_id,
        &id,
        &old_syn.generation.profile_snapshot,
        &old_syn.audio_synthesis.text,
        &old_syn.audio_synthesis.language,
        &old_syn.generation.model_snapshot,
        old_syn.generation.additional_settings.as_deref(),
    ).await.map_err(|e| e.to_string())?;
    
    if !old_syn.audio_synthesis.output_path.is_empty() {
        let _ = tokio::fs::remove_file(&old_syn.audio_synthesis.output_path).await;
    }
    
    let _ = synthesis_repo::delete_generation(&state.pool, &old_syn.generation.id).await;
    
    let audio_synthesis = synthesis_repo::get_audio_synthesis(&state.pool, &id).await
        .map_err(|e| e.to_string())?;

    let additional_settings = old_syn.generation.additional_settings
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
        
    let model_id = if let Ok(val) = serde_json::from_str::<serde_json::Value>(&old_syn.generation.model_snapshot) {
        val.get("id").or_else(|| val.get("modelId")).and_then(|v| v.as_str()).unwrap_or("omnivoice").to_string()
    } else {
        "omnivoice".to_string()
    };

    let instruct = if let Ok(val) = serde_json::from_str::<serde_json::Value>(&old_syn.generation.profile_snapshot) {
        val.get("instruct").and_then(|v| v.as_str()).map(|s| s.to_string())
    } else {
        None
    };
    
    let ref_audio = if let Ok(val) = serde_json::from_str::<serde_json::Value>(&old_syn.generation.profile_snapshot) {
        val.get("refAudioPath").or_else(|| val.get("ref_audio_path")).and_then(|v| v.as_str()).map(|s| s.to_string())
    } else {
        None
    };

    let ref_text = if let Ok(val) = serde_json::from_str::<serde_json::Value>(&old_syn.generation.profile_snapshot) {
        val.get("refText").or_else(|| val.get("ref_text")).and_then(|v| v.as_str()).map(|s| s.to_string())
    } else {
        None
    };

    let job = GenerationJob {
        id: new_gen_id,
        profile_id: old_syn.audio_synthesis.profile_id,
        text: old_syn.audio_synthesis.text,
        language: old_syn.audio_synthesis.language,
        model_id,
        instruct,
        ref_audio,
        ref_text,
        additional_settings,
    };

    state.voice_queue.sender.send(job).await.map_err(|e| {
        error!("Failed to queue regeneration task: {}", e);
        e.to_string()
    })?;

    Ok(serde_json::json!({
        "message": "Regeneration Queued",
        "data": audio_synthesis
    }))
}

#[tauri::command]
pub async fn get_audio_synthesis_by_id(
    id: String,
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    let synthesis = synthesis_repo::get_audio_synthesis(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())?;

    Ok(serde_json::json!({ "data": synthesis }))
}

fn abort_task(state: &State<'_, AppState>, id: &str) {
    if let Ok(mut tasks) = state.voice_queue.active_tasks.lock() {
        if let Some(task) = tasks.remove(id) {
            task.abort();
            info!("Aborted generation task {}", id);
        }
    }
}

#[tauri::command]
pub async fn delete_audio_synthesis(
    id: String,
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    if let Ok(syn) = synthesis_repo::get_audio_synthesis(&state.pool, &id).await {
        let _ = tokio::fs::remove_file(&syn.audio_synthesis.output_path).await;
        abort_task(&state, &syn.audio_synthesis.generation_id);
        let _ = synthesis_repo::delete_generation(&state.pool, &syn.audio_synthesis.generation_id).await;
    } else if let Ok(gen) = synthesis_repo::get_generation(&state.pool, &id).await {
        abort_task(&state, &gen.id);
        let _ = synthesis_repo::delete_generation(&state.pool, &gen.id).await;
    }

    Ok(serde_json::json!({ "message": "Deleted successfully" }))
}

#[tauri::command(rename = "delete_audio_synthesis_alias")]
pub async fn delete_audio_synthesis_alias(id: String, state: State<'_, AppState>) -> Result<(), String> {
    delete_audio_synthesis(id, state).await.map(|_| ())
}

#[tauri::command]
pub async fn cancel_audio_synthesis(
    id: String,
    state: State<'_, AppState>,
    app_handle: AppHandle,
) -> Result<serde_json::Value, String> {
    abort_task(&state, &id);

    synthesis_repo::update_status(
        &state.pool,
        &id,
        "cancelled",
        None,
        Some("Cancelled by user"),
        None,
    )
    .await
    .map_err(|e| {
        error!("Failed to update cancelled status: {}", e);
        e.to_string()
    })?;

    crate::commands::status::emit_status_event(
        &app_handle,
        crate::commands::status::StatusEvent::JobFailed {
            id: id.clone(),
            error: "Cancelled by user".to_string(),
        },
    );

    Ok(serde_json::json!({ "message": "Task cancelled successfully" }))
}

#[tauri::command(rename = "cancel_audio_synthesis_alias")]
pub async fn cancel_audio_synthesis_alias(
    id: String,
    state: State<'_, AppState>,
    app_handle: AppHandle,
) -> Result<(), String> {
    cancel_audio_synthesis(id, state, app_handle).await.map(|_| ())
}

#[tauri::command]
pub async fn download_audio_synthesis(
    id: String,
    save_path: String,
    state: State<'_, AppState>,
    app_handle: AppHandle,
) -> Result<String, String> {
    let syn = match synthesis_repo::get_audio_synthesis(&state.pool, &id).await {
        Ok(s) => s,
        Err(_) => synthesis_repo::get_audio_synthesis_by_generation_id(&state.pool, &id)
            .await
            .map_err(|e| e.to_string())?,
    };

    let output_path = syn.audio_synthesis.output_path;
    
    let task_id = format!("download-{}", uuid::Uuid::new_v4());
    let task_id_clone = task_id.clone();
    
    tauri::async_runtime::spawn(async move {
        use tauri::Emitter;
        let _ = app_handle.emit("download_progress", crate::events::TaskEventPayload::<()> {
            task_id: task_id_clone.clone(),
            status: crate::events::TaskStatus::Progress,
            progress: 0,
            message: Some("Starting download...".to_string()),
            data: None,
            error: None,
        });

        match tokio::fs::copy(&output_path, &save_path).await {
            Ok(_) => {
                let _ = app_handle.emit("download_complete", crate::events::TaskEventPayload::<()> {
                    task_id: task_id_clone.clone(),
                    status: crate::events::TaskStatus::Success,
                    progress: 100,
                    message: Some("Download complete".to_string()),
                    data: None,
                    error: None,
                });
            }
            Err(e) => {
                let err_msg = std::string::ToString::to_string(&e);
                let _ = app_handle.emit("download_error", crate::events::TaskEventPayload::<()> {
                    task_id: task_id_clone.clone(),
                    status: crate::events::TaskStatus::Error,
                    progress: 0,
                    message: Some(err_msg.clone()),
                    data: None,
                    error: Some(err_msg),
                });
            }
        }
    });

    Ok(task_id)
}
