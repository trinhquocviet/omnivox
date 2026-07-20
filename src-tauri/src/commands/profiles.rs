use crate::api::AppState;
use crate::db::{
    models::{NewAudioProfile, AudioProfileResponse},
    repos::profile_repo,
};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager, State};
use uuid::Uuid;

fn save_audio_file(app: &AppHandle, audio_bytes: &[u8], extension: &str) -> Result<PathBuf, String> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;

    let profiles_dir = app_data_dir.join("profiles");

    if !profiles_dir.exists() {
        fs::create_dir_all(&profiles_dir)
            .map_err(|e| format!("Failed to create profiles directory: {}", e))?;
    }

    let file_id = Uuid::new_v4().to_string();
    let file_name = format!("{}.{}", file_id, extension.trim_start_matches('.'));
    let file_path = profiles_dir.join(file_name);

    fs::write(&file_path, audio_bytes).map_err(|e| format!("Failed to save audio file: {}", e))?;

    Ok(file_path)
}

fn delete_audio_file(path_str: &str) {
    let path = PathBuf::from(path_str);
    // TODO: Ensure path is within the app_data_dir to prevent directory traversal
    if path.exists() {
        let _ = fs::remove_file(path);
    }
}

use crate::db::models::PaginatedResponse;

#[tauri::command]
pub async fn get_profiles(
    state: State<'_, AppState>,
    language: Option<String>,
    cursor: Option<String>,
    limit: Option<i32>,
) -> Result<PaginatedResponse<AudioProfileResponse>, String> {
    let paginated = profile_repo::list(&state.pool, language.as_deref(), cursor.as_deref(), limit)
        .await
        .map_err(|e| e.to_string())?;

    let models = crate::api::models::get_models_list(&state.pool).await;

    let items = paginated.items.into_iter().map(|p| {
        let model = models.iter().find(|m| m.id == p.default_engine).cloned();
        AudioProfileResponse { profile: p, model }
    }).collect();

    Ok(PaginatedResponse {
        items,
        next_cursor: paginated.next_cursor,
        has_more: paginated.has_more,
    })
}

#[tauri::command]
pub async fn create_profile(
    app: AppHandle,
    state: State<'_, AppState>,
    title: String,
    description: Option<String>,
    language: String,
    ref_text: Option<String>,
    instruct: Option<String>,
    default_engine: Option<String>,
    audio_bytes: Vec<u8>,
    audio_extension: String,
) -> Result<AudioProfileResponse, String> {
    // Input validation
    let trimmed_title = title.trim();
    if trimmed_title.is_empty() {
        return Err("Title cannot be empty".to_string());
    }

    let file_path = save_audio_file(&app, &audio_bytes, &audio_extension)?;

    let new_profile = NewAudioProfile {
        title: trimmed_title.to_string(),
        description,
        language,
        ref_audio_path: file_path.to_string_lossy().to_string(),
        ref_text,
        instruct,
        default_engine,
    };

    let profile = profile_repo::create(&state.pool, &new_profile)
        .await
        .map_err(|e| format!("Failed to create profile record: {}", e))?;

    let models = crate::api::models::get_models_list(&state.pool).await;
    let model = models.iter().find(|m| m.id == profile.default_engine).cloned();

    Ok(AudioProfileResponse { profile, model })
}

#[tauri::command]
pub async fn delete_profile(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    if let Ok(Some(profile)) = profile_repo::get(&state.pool, &id).await {
        delete_audio_file(&profile.ref_audio_path);
    }

    profile_repo::delete(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_profile(state: State<'_, AppState>, id: String) -> Result<AudioProfileResponse, String> {
    let profile = profile_repo::get(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())?;

    let profile = profile.ok_or_else(|| "Profile not found".to_string())?;
    let models = crate::api::models::get_models_list(&state.pool).await;
    let model = models.iter().find(|m| m.id == profile.default_engine).cloned();

    Ok(AudioProfileResponse { profile, model })
}

#[tauri::command]
pub async fn update_profile(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    title: String,
    description: Option<String>,
    language: String,
    ref_text: Option<String>,
    instruct: Option<String>,
    default_engine: Option<String>,
    audio_bytes: Vec<u8>,
    audio_extension: String,
) -> Result<AudioProfileResponse, String> {
    let trimmed_title = title.trim();
    if trimmed_title.is_empty() {
        return Err("Title cannot be empty".to_string());
    }

    let existing = profile_repo::get(&state.pool, &id)
        .await
        .map_err(|e| format!("Failed to get existing profile: {}", e))?
        .ok_or_else(|| "Profile not found".to_string())?;

    let mut audio_path = existing.ref_audio_path.clone();

    if !audio_bytes.is_empty() {
        let file_path = save_audio_file(&app, &audio_bytes, &audio_extension)?;
        audio_path = file_path.to_string_lossy().to_string();
        
        delete_audio_file(&existing.ref_audio_path);
    }

    let profile = profile_repo::update(
        &state.pool,
        &id,
        trimmed_title,
        description.as_deref(),
        &language,
        &audio_path,
        ref_text
            .as_deref()
            .unwrap_or(existing.ref_text.as_deref().unwrap_or("")),
        instruct.as_deref(),
        default_engine.as_deref(),
    )
    .await
    .map_err(|e| format!("Failed to update profile record: {}", e))?;

    let models = crate::api::models::get_models_list(&state.pool).await;
    let model = models.iter().find(|m| m.id == profile.default_engine).cloned();

    Ok(AudioProfileResponse { profile, model })
}

