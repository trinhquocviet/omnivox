use std::path::Path;

fn is_allowed_audio_extension(path_str: &str) -> bool {
    let path = Path::new(path_str);
    if let Some(ext) = path.extension() {
        if let Some(ext_str) = ext.to_str() {
            let lower_ext = ext_str.to_lowercase();
            return matches!(
                lower_ext.as_str(),
                "wav" | "mp3" | "m4a" | "ogg" | "flac" | "aac"
            );
        }
    }
    false
}

#[tauri::command]
pub fn read_audio_file(path: String) -> Result<Vec<u8>, String> {
    if !is_allowed_audio_extension(&path) {
        return Err("File is not a supported audio format.".into());
    }
    std::fs::read(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_audio_duration_ms(path: String) -> Result<u64, String> {
    if !is_allowed_audio_extension(&path) {
        return Err("File is not a supported audio format.".into());
    }
    let reader = hound::WavReader::open(&path).map_err(|e| e.to_string())?;
    let spec = reader.spec();
    let duration = reader.duration();
    let duration_ms = (duration as u64 * 1000) / spec.sample_rate as u64;
    Ok(duration_ms)
}
