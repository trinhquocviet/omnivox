use parking_lot::RwLock;
use std::collections::VecDeque;
use std::sync::Arc;
use std::path::{Path, PathBuf};
use std::fs;

const MAX_FILE_SIZE: u64 = 5 * 1024 * 1024; // 5MB
const RETAIN_LINES: usize = 20;

pub struct LoggerState {
    pub action_buffer: Arc<RwLock<VecDeque<String>>>,
}

impl LoggerState {
    pub fn new() -> Self {
        Self {
            action_buffer: Arc::new(RwLock::new(VecDeque::with_capacity(50))), // Keep last 50 actions
        }
    }

    pub fn push_action(&self, action: String) {
        let mut buffer = self.action_buffer.write();
        if buffer.len() >= 50 {
            buffer.pop_front();
        }
        buffer.push_back(action);
    }

    pub fn get_trace(&self) -> String {
        let buffer = self.action_buffer.read();
        let actions: Vec<String> = buffer.iter().cloned().collect();
        if actions.is_empty() {
            "None".to_string()
        } else {
            actions.join(" -> ")
        }
    }
}

pub fn enforce_log_limits(file_path: &Path) -> std::io::Result<()> {
    if !file_path.exists() {
        return Ok(());
    }
    
    let metadata = fs::metadata(file_path)?;
    let size_exceeded = metadata.len() > MAX_FILE_SIZE;
    
    if size_exceeded {
        let content = fs::read_to_string(file_path)?;
        let lines: Vec<&str> = content.lines().collect();
        let total_lines = lines.len();
        
        if total_lines > RETAIN_LINES {
            let retained = lines[total_lines - RETAIN_LINES..].join("\n");
            fs::write(file_path, retained + "\n")?;
        }
    }
    Ok(())
}

pub fn get_log_file_path(app_handle: &tauri::AppHandle) -> Result<PathBuf, String> {
    use tauri::Manager;
    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?;
        
    // Create the app_data_dir if it doesn't exist
    if !app_data_dir.exists() {
        let _ = fs::create_dir_all(&app_data_dir);
    }
        
    Ok(app_data_dir.join("omnivox_error.log"))
}

pub fn append_log(app_handle: &tauri::AppHandle, log_entry: &str) -> std::io::Result<()> {
    use tauri::{Manager, Emitter};
    
    let formatted_entry = if let Some(state) = app_handle.try_state::<LoggerState>() {
        let trace = state.get_trace();
        format!("{}\n  [Action Trace: {}]", log_entry, trace)
    } else {
        log_entry.to_string()
    };

    if let Ok(file_path) = get_log_file_path(app_handle) {
        // Enforce limits before appending
        let _ = enforce_log_limits(&file_path);
        
        // Append log
        use std::io::Write;
        let mut file = std::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(&file_path)?;
            
        writeln!(file, "{}", formatted_entry)?;
        
        // Emit event to frontend
        let _ = app_handle.emit("log_emitted", &formatted_entry);
    }
    
    Ok(())
}

pub trait AppHandleLoggerExt {
    fn log_action(&self, message: &str);
}

impl AppHandleLoggerExt for tauri::AppHandle {
    fn log_action(&self, message: &str) {
        let _ = append_log(self, message);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;
    use std::io::Write;

    #[test]
    fn test_action_buffer_limits() {
        let state = LoggerState::new();
        for i in 0..55 {
            state.push_action(format!("Action {}", i));
        }
        let buffer = state.action_buffer.read();
        assert_eq!(buffer.len(), 50);
        assert_eq!(buffer.front().unwrap(), "Action 5");
        assert_eq!(buffer.back().unwrap(), "Action 54");
    }

    #[test]
    fn test_log_rotation_size() {
        let dir = tempdir().unwrap();
        let file_path = dir.path().join("test.log");
        
        // Create a fake large file
        {
            let mut file = fs::File::create(&file_path).unwrap();
            // write exactly 25 lines
            for i in 0..25 {
                writeln!(file, "Line {}", i).unwrap();
            }
            // pad with zeroes to exceed 5MB
            let pad = vec![0u8; (5 * 1024 * 1024) as usize + 10];
            file.write_all(&pad).unwrap();
        }
        
        enforce_log_limits(&file_path).unwrap();
        
        let content = fs::read_to_string(&file_path).unwrap();
        let lines: Vec<&str> = content.lines().collect();
        // Since we pad with zeroes at the end of line 24, it won't add extra newlines.
        assert_eq!(lines.len(), 20); // exactly 20 lines retained
    }

    #[test]
    fn test_error_log_formatting() {
        let state = LoggerState::new();
        state.push_action("User clicked 'Test'".to_string());
        
        let trace = state.get_trace();
        let formatted = format!("[ERROR] Something went wrong\n  [Action Trace: {}]", trace);
        
        assert!(formatted.contains("[ERROR] Something went wrong"));
        assert!(formatted.contains("[Action Trace: User clicked 'Test']"));
    }
}
