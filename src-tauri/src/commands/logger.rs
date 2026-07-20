use tauri::State;
use crate::logger::LoggerState;

#[tauri::command]
pub fn track_action(action: String, state: State<'_, LoggerState>) {
    state.push_action(action);
}

#[tauri::command]
pub fn get_initial_logs(app_handle: tauri::AppHandle) -> Result<String, String> {
    if let Ok(file_path) = crate::logger::get_log_file_path(&app_handle) {
        if file_path.exists() {
            if let Ok(content) = std::fs::read_to_string(&file_path) {
                return Ok(content);
            }
        }
    }
    Ok(String::new())
}
