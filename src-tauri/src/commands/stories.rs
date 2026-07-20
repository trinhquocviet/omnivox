use crate::api::AppState;
use crate::audio::merger::{merge_story_clips, MergeClipItem};
use crate::db::models::{NewStory, NewStoryClip, NewStoryResource, Story, StoryClip, StoryResource};
use crate::db::repos::story_repo::ClipReorderParams;
use crate::db::repos::{story_repo, synthesis_repo};
use std::path::PathBuf;
use tauri::{Manager, State};
use serde_json::{json, Value};

use crate::db::models::PaginatedResponse;

#[tauri::command]
pub async fn get_stories(
    cursor: Option<String>,
    limit: Option<i32>,
    state: State<'_, AppState>,
) -> Result<PaginatedResponse<Story>, String> {
    let limit_val = limit.unwrap_or(12) as usize;
    let mut stories = story_repo::list(&state.pool, cursor, limit)
        .await
        .map_err(|e| e.to_string())?;

    let has_more = stories.len() > limit_val;
    if has_more {
        stories.pop();
    }

    let next_cursor = if has_more {
        stories.last().map(|s| s.created_at.clone())
    } else {
        None
    };

    Ok(PaginatedResponse {
        items: stories,
        next_cursor,
        has_more,
    })
}

#[tauri::command]
pub async fn create_story(
    payload: NewStory,
    state: State<'_, AppState>,
) -> Result<Story, String> {
    let story = story_repo::create(&state.pool, &payload)
        .await
        .map_err(|e| e.to_string())?;
    Ok(story)
}

#[tauri::command]
pub async fn get_story(
    id: String,
    state: State<'_, AppState>,
) -> Result<Value, String> {
    let story = story_repo::get(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Story not found".to_string())?;

    let clips = story_repo::get_clips(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())?;

    let mut response = serde_json::to_value(story).unwrap();
    response["clips"] = serde_json::to_value(clips).unwrap();

    Ok(response)
}

#[tauri::command]
pub async fn update_story(
    id: String,
    payload: NewStory,
    state: State<'_, AppState>,
) -> Result<Story, String> {
    let story = story_repo::update(
        &state.pool,
        &id,
        &payload.title,
        payload.description.as_deref(),
    )
    .await
    .map_err(|e| e.to_string())?;
    Ok(story)
}

#[tauri::command]
pub async fn delete_story(
    id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    story_repo::delete(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn add_story_clip(
    id: String,
    payload: NewStoryClip,
    state: State<'_, AppState>,
) -> Result<StoryClip, String> {
    let clip = story_repo::add_clip(&state.pool, &id, &payload)
        .await
        .map_err(|e| e.to_string())?;
    Ok(clip)
}

#[tauri::command]
pub async fn remove_story_clip(
    id: String,
    clip_id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    story_repo::remove_clip(&state.pool, &id, &clip_id)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn reorder_story_clips(
    id: String,
    payload: Vec<ClipReorderParams>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    story_repo::reorder_clips(&state.pool, &id, &payload)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn build_story(
    id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let clips = story_repo::get_clips(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())?;

    if clips.is_empty() {
        return Err("Cannot build an empty story".to_string());
    }

    let mut merge_items = Vec::new();
    for clip in clips {
        let synthesis = synthesis_repo::get_audio_synthesis(&state.pool, &clip.audio_synthesis_id)
            .await
            .map_err(|e: anyhow::Error| e.to_string())?;

        if let Some(path) = Some(synthesis.audio_synthesis.output_path) {
            merge_items.push(MergeClipItem {
                audio_path: PathBuf::from(path),
                gap_ms: clip.gap_ms as u32,
                trim_start_ms: clip.trim_start_ms as u32,
                trim_end_ms: clip.trim_end_ms as u32,
            });
        }
    }

    let output_dir = state
        .app_handle
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("stories");

    std::fs::create_dir_all(&output_dir).map_err(|e| e.to_string())?;

    let output_path = output_dir.join(format!("{}.wav", id));
    let output_path_clone = output_path.clone();

    let path_str = tokio::task::spawn_blocking(move || -> Result<String, String> {
        if let Err(e) = merge_story_clips(&merge_items, &output_path_clone) {
            Err(format!("Failed to merge story: {}", e))
        } else {
            Ok(output_path_clone.to_string_lossy().to_string())
        }
    })
    .await
    .map_err(|e| e.to_string())??;

    let _ = story_repo::update_built_audio(&state.pool, &id, &path_str).await;

    Ok(())
}

#[tauri::command]
pub async fn export_story(
    id: String,
    save_path: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let story = story_repo::get(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "Story not found".to_string())?;

    if let Some(built_audio_path) = story.built_audio_path {
        let path = PathBuf::from(&built_audio_path);
        if path.exists() {
            tokio::fs::copy(&path, PathBuf::from(&save_path))
                .await
                .map_err(|e| format!("Failed to copy file: {}", e))?;
            return Ok(());
        }
    }
    
    Err("Story audio has not been built or file is missing".to_string())
}

#[tauri::command]
pub async fn get_story_resources(
    id: String,
    state: State<'_, AppState>,
) -> Result<Value, String> {
    let resources = story_repo::get_story_resources(&state.pool, &id)
        .await
        .map_err(|e| e.to_string())?;
    Ok(json!({ "items": resources }))
}

#[tauri::command]
pub async fn add_story_resource(
    id: String,
    payload: NewStoryResource,
    state: State<'_, AppState>,
) -> Result<StoryResource, String> {
    let resource = story_repo::add_story_resource(&state.pool, &id, &payload)
        .await
        .map_err(|e| e.to_string())?;
    Ok(resource)
}

#[tauri::command]
pub async fn remove_story_resource(
    id: String,
    audio_synthesis_id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    story_repo::remove_story_resource(&state.pool, &id, &audio_synthesis_id)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}
