use tauri::State;
use crate::api::AppState;
use crate::api::models::ModelConfig;
use crate::services::model_service::ModelService;

#[tauri::command]
pub async fn add_model(
    name: String,
    description: Option<String>,
    hf_link: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    ModelService::add_model(
        name,
        description,
        hf_link,
        &state.pool,
        state.event_tx.clone(),
    )
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn delete_model(
    id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    ModelService::delete_model_from_db(&id, state.config.ports.sidecar, &state.pool)
        .await
        .map_err(|e| e.to_string())
}

use crate::db::models::PaginatedResponse;

#[tauri::command]
pub async fn get_models_list(
    state: State<'_, AppState>,
    cursor: Option<String>,
    limit: Option<i32>,
) -> Result<PaginatedResponse<ModelConfig>, String> {
    let all_models = crate::api::models::get_models_list(&state.pool).await;
    let limit_val = limit.unwrap_or(12) as usize;
    
    let start_idx = if let Some(c) = cursor {
        all_models.iter().position(|m| m.id == c).map(|idx| idx + 1).unwrap_or(0)
    } else {
        0
    };
    
    let end_idx = (start_idx + limit_val).min(all_models.len());
    let items = all_models[start_idx..end_idx].to_vec();
    
    let has_more = end_idx < all_models.len();
    let next_cursor = if has_more {
        items.last().map(|m| m.id.clone())
    } else {
        None
    };

    Ok(PaginatedResponse {
        items,
        next_cursor,
        has_more,
    })
}
