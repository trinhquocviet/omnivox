use crate::db::models::AdditionalSettings;
use crate::db::repos::synthesis_repo;
use reqwest::Client;
use serde_json::json;
use sqlx::SqlitePool;
use std::collections::HashMap;
use std::path::PathBuf;
#[cfg(debug_assertions)]
use std::process::Stdio;
use std::sync::Arc;
use tauri::Emitter;
#[cfg(debug_assertions)]
use tokio::process::Command;
use tokio::sync::{mpsc, Semaphore};
use tracing::{debug, error, info, instrument};
use crate::logger::AppHandleLoggerExt;

pub type SidecarHandle = Arc<std::sync::Mutex<Option<u32>>>;

#[derive(Debug, Clone)]
pub struct GenerationJob {
    pub id: String,
    pub profile_id: Option<String>,
    pub text: String,
    pub language: String,
    pub model_id: String,
    pub instruct: Option<String>,
    pub ref_audio: Option<String>,
    pub ref_text: Option<String>,
    pub additional_settings: AdditionalSettings,
}

fn get_wav_duration_ms(bytes: &[u8]) -> Option<i64> {
    if bytes.len() < 44 {
        return None;
    }
    let byte_rate = u32::from_le_bytes(bytes[28..32].try_into().unwrap_or([0; 4])) as i64;
    let data_size = u32::from_le_bytes(bytes[40..44].try_into().unwrap_or([0; 4])) as i64;
    if byte_rate > 0 {
        Some((data_size * 1000) / byte_rate)
    } else {
        None
    }
}

impl GenerationJob {
    pub fn to_tts_payload(&self) -> serde_json::Value {
        json!({
            "text": self.text,
            "language": self.language,
            "ref_audio": self.ref_audio,
            "ref_text": self.ref_text,
            "instruct": self.instruct,
            "inference_steps": self.additional_settings.inference_steps,
            "guidance_scale": self.additional_settings.guidance_scale,
            "speed": self.additional_settings.speed,
            "duration": self.additional_settings.duration,
            "denoise": self.additional_settings.denoise,
            "preprocess_prompt": self.additional_settings.preprocess_prompt,
            "postprocess_output": self.additional_settings.postprocess_output,
        })
    }
}

#[derive(Clone)]
pub struct QueueHandle {
    pub sender: mpsc::Sender<GenerationJob>,
    pub active_tasks: Arc<std::sync::Mutex<HashMap<String, tauri::async_runtime::JoinHandle<()>>>>,
}

pub fn start_server(app_handle: tauri::AppHandle, sidecar_port: u16) -> SidecarHandle {
    let handle = Arc::new(std::sync::Mutex::new(None));
    let handle_clone = handle.clone();
    
    let app_handle_spawn = app_handle.clone();
    tauri::async_runtime::spawn(async move {
        let app_handle = app_handle_spawn;
        
        if crate::commands::status::fetch_sidecar_status(sidecar_port).await.is_some() {
            let msg = format!("Sidecar already running on port {}", sidecar_port);
            info!("{}", msg);
            app_handle.log_action(&format!("[SIDECAR INFO] {}", msg));
            return;
        }

        if !is_port_available(sidecar_port) {
            let err_msg = format!("Port {} is not available or in use", sidecar_port);
            error!("{}", err_msg);
            app_handle.log_action(&format!("[SIDECAR ERROR] {}", err_msg));
            emit_sidecar_state(&app_handle, sidecar_port, crate::commands::status::SidecarState::Error);
            return;
        }
        
        app_handle.log_action(&format!("[SIDECAR START] Starting sidecar on port {}", sidecar_port));
        emit_sidecar_state(&app_handle, sidecar_port, crate::commands::status::SidecarState::Starting);
        
        #[cfg(debug_assertions)]
        spawn_sidecar_debug(&app_handle, sidecar_port, handle_clone).await;
        
        #[cfg(not(debug_assertions))]
        spawn_sidecar_release(&app_handle, sidecar_port, handle_clone).await;
    });

    let app_handle_wait = app_handle.clone();
    tauri::async_runtime::spawn(async move {
        wait_for_sidecar(&app_handle_wait, sidecar_port).await;
    });
    
    handle
}

fn is_port_available(port: u16) -> bool {
    let addr = format!("127.0.0.1:{}", port);
    std::net::TcpListener::bind(&addr).is_ok()
}

fn emit_sidecar_state(app_handle: &tauri::AppHandle, port: u16, state: crate::commands::status::SidecarState) {
    let _ = app_handle.emit("sidecar_status", crate::commands::status::SidecarStatus {
        id: "omnivoice".to_string(),
        name: "OmniVoice".to_string(),
        status: state.clone(),
        port: if matches!(state, crate::commands::status::SidecarState::Error) { None } else { Some(port) },
    });
}

pub async fn shutdown_sidecar(handle: SidecarHandle, sidecar_port: u16) {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(2))
        .build()
        .unwrap_or_default();
        
    let _ = client.post(format!("http://127.0.0.1:{}/shutdown", sidecar_port)).send().await;
    
    if let Ok(lock) = handle.lock() {
        if let Some(pid) = *lock {
            #[cfg(unix)]
            unsafe {
                libc::killpg(pid as i32, libc::SIGKILL);
            }
        }
    }
}

#[cfg(debug_assertions)]
fn build_sidecar_cmd_debug(sidecar_port: u16) -> Command {
    let mut p = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    p.push("OmniVoice");

    let mut cmd = Command::new("uv");
    
    #[cfg(unix)]
    cmd.process_group(0);
    
    cmd.arg("run").arg("server.py");
    cmd.env("PORT", sidecar_port.to_string());
    cmd.env("PARENT_PID", std::process::id().to_string());
    cmd.current_dir(p);
    cmd.stdout(Stdio::inherit());
    cmd.stderr(Stdio::inherit());
    cmd
}

#[cfg(debug_assertions)]
async fn spawn_sidecar_debug(app_handle: &tauri::AppHandle, sidecar_port: u16, handle: SidecarHandle) {
    let mut p = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    p.push("OmniVoice");
    info!("Starting OmniVoice server via uv run server.py in {:?}", p);

    let mut cmd = build_sidecar_cmd_debug(sidecar_port);

    match cmd.spawn() {
        Ok(mut child) => {
            if let Some(pid) = child.id() {
                if let Ok(mut lock) = handle.lock() {
                    *lock = Some(pid);
                }
            }
            let _ = child.wait().await;
            if let Ok(mut lock) = handle.lock() {
                *lock = None;
            }
            error!("OmniVoice server (uv) exited unexpectedly");
            app_handle.log_action("[SIDECAR ERROR] Server (uv) exited unexpectedly");
        }
        Err(e) => {
            error!("Failed to start OmniVoice server via uv: {}", e);
            app_handle.log_action(&format!("[SIDECAR ERROR] Failed to start server via uv: {}", e));
        }
    }
}

#[cfg(not(debug_assertions))]
async fn spawn_sidecar_release(app_handle: &tauri::AppHandle, sidecar_port: u16, handle: SidecarHandle) {
    use tauri::Manager;

    let app_data = app_handle.path().app_data_dir().unwrap_or_else(|_| PathBuf::from("."));
    let sidecar_dir = app_data.join("sidecar");
    let server_bin = get_server_binary_path(&sidecar_dir);

    if let Err(e) = ensure_sidecar_extracted(app_handle, &sidecar_dir, &server_bin).await {
        error!("Extraction failed: {}", e);
        return;
    }

    info!("Starting OmniVoice server via sidecar API at {:?}", server_bin);
    spawn_and_monitor_sidecar(app_handle, sidecar_port, handle, &server_bin).await;
}

#[cfg(not(debug_assertions))]
fn get_server_binary_path(sidecar_dir: &PathBuf) -> PathBuf {
    if cfg!(target_os = "windows") {
        sidecar_dir.join("omnivoice-server").join("omnivoice-server.exe")
    } else {
        sidecar_dir.join("omnivoice-server").join("omnivoice-server")
    }
}

#[cfg(not(debug_assertions))]
async fn ensure_sidecar_extracted(app_handle: &tauri::AppHandle, sidecar_dir: &PathBuf, server_bin: &PathBuf) -> anyhow::Result<()> {
    use tauri::Manager;
    if server_bin.exists() {
        return Ok(());
    }

    info!("OmniVoice server binary not found at {:?}, extracting...", server_bin);
    let resource_dir = app_handle.path().resource_dir().unwrap_or_else(|_| PathBuf::from("."));
    let tar_path = resource_dir.join("OmniVoice").join("dist").join("omnivoice-server.tar.gz");
    
    if !tar_path.exists() {
        let msg = format!("omnivoice-server.tar.gz not found in resources at {:?}", tar_path);
        error!("{}", msg);
        anyhow::bail!(msg);
    }

    tokio::fs::create_dir_all(sidecar_dir).await?;
    
    let tar_status = tokio::process::Command::new("tar")
        .args(["-xzf", tar_path.to_str().unwrap(), "-C", sidecar_dir.to_str().unwrap()])
        .status()
        .await?;
        
    if tar_status.success() {
        info!("Successfully extracted omnivoice-server.tar.gz to AppData");
        Ok(())
    } else {
        let msg = "Failed to extract omnivoice-server.tar.gz".to_string();
        app_handle.log_action(&format!("[SIDECAR ERROR] {}", msg));
        anyhow::bail!(msg);
    }
}

#[cfg(not(debug_assertions))]
async fn spawn_and_monitor_sidecar(app_handle: &tauri::AppHandle, sidecar_port: u16, handle: SidecarHandle, server_bin: &PathBuf) {
    use tauri_plugin_shell::ShellExt;
    let sidecar_cmd = app_handle.shell().command(server_bin.to_str().unwrap());
    
    let cmd = sidecar_cmd
        .env("PORT", sidecar_port.to_string())
        .env("PARENT_PID", std::process::id().to_string());
        
    match cmd.spawn() {
        Ok((mut rx, child)) => {
            if let Ok(mut lock) = handle.lock() {
                *lock = Some(child.pid());
            }
            
            while let Some(event) = rx.recv().await {
                if let tauri_plugin_shell::process::CommandEvent::Terminated(payload) = event {
                    error!("OmniVoice server exited unexpectedly with code {:?}", payload.code);
                    break;
                }
            }
            
            if let Ok(mut lock) = handle.lock() {
                *lock = None;
            }
            app_handle.log_action("[SIDECAR ERROR] Server exited unexpectedly");
        }
        Err(e) => {
            error!("Failed to spawn OmniVoice sidecar: {}", e);
            app_handle.log_action(&format!("[SIDECAR ERROR] Failed to spawn sidecar: {}", e));
        }
    }
}

async fn wait_for_sidecar(app_handle: &tauri::AppHandle, sidecar_port: u16) {
    let mut attempts = 0;
    loop {
        if crate::commands::status::fetch_sidecar_status(sidecar_port).await.is_some() {
            emit_sidecar_state(app_handle, sidecar_port, crate::commands::status::SidecarState::Running);
            break;
        }
        tokio::time::sleep(std::time::Duration::from_millis(1000)).await;
        attempts += 1;
        if attempts > 300 { // Give up after 300 seconds (5 minutes)
            emit_sidecar_state(app_handle, sidecar_port, crate::commands::status::SidecarState::Error);
            break;
        }
    }
}

pub fn start_queue(
    db: SqlitePool,
    app_data_dir: PathBuf,
    max_concurrent: usize,
    app_handle: tauri::AppHandle,
    sidecar_port: u16,
) -> QueueHandle {
    let (tx, mut rx) = mpsc::channel::<GenerationJob>(256);
    let semaphore = Arc::new(Semaphore::new(max_concurrent));
    let active_tasks = Arc::new(std::sync::Mutex::new(HashMap::new()));
    let active_tasks_clone = active_tasks.clone();
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(300))
        .build()
        .unwrap();

    tauri::async_runtime::spawn(async move {
        while let Some(job) = rx.recv().await {
            let permit = Arc::clone(&semaphore).acquire_owned().await.unwrap();
            let db = db.clone();
            let app_data_dir_clone = app_data_dir.clone();
            let app_handle = app_handle.clone();
            let job_id_for_task = job.id.clone();
            let job_id_for_map = job.id.clone();
            let active_tasks_inner = active_tasks_clone.clone();
            let client = client.clone();

            let handle = tauri::async_runtime::spawn(async move {
                let _permit = permit;
                execute_job_task(job, db, app_data_dir_clone, app_handle, client, sidecar_port).await;
                if let Ok(mut map) = active_tasks_inner.lock() {
                    map.remove(&job_id_for_task);
                }
            });

            if let Ok(mut map) = active_tasks_clone.lock() {
                map.insert(job_id_for_map, handle);
            }
        }
    });

    QueueHandle {
        sender: tx,
        active_tasks,
    }
}

async fn execute_job_task(
    job: GenerationJob,
    db: SqlitePool,
    app_data_dir: PathBuf,
    app_handle: tauri::AppHandle,
    client: reqwest::Client,
    sidecar_port: u16,
) {
    let job_id = job.id.clone();
    let text_excerpt = if job.text.chars().count() > 30 {
        format!("{}...", job.text.chars().take(30).collect::<String>())
    } else {
        job.text.clone()
    };

    crate::commands::status::emit_status_event(
        &app_handle,
        crate::commands::status::StatusEvent::JobStarted(
            crate::commands::status::JobStatus {
                id: job_id.clone(),
                job_type: "generation".to_string(),
                description: format!("Generating: {}", text_excerpt),
            },
        ),
    );

    let _ = app_handle.emit("generation_progress", crate::events::TaskEventPayload::<()> {
        task_id: job_id.clone(),
        status: crate::events::TaskStatus::Progress,
        progress: 0,
        message: Some(format!("Generating: {}", text_excerpt)),
        data: None,
        error: None,
    });
    
    app_handle.log_action(&format!("[JOB START] Generation job {} started: {}", job_id, text_excerpt));
    
    let result = process_job(&job, &db, app_data_dir, &client, sidecar_port).await;
    handle_job_result(&app_handle, &db, &job_id, result).await;
}

async fn handle_job_result(
    app_handle: &tauri::AppHandle,
    db: &SqlitePool,
    job_id: &str,
    result: anyhow::Result<(PathBuf, Option<i64>)>,
) {
    use tauri::Emitter;
    match result {
        Ok((path, duration_ms)) => {
            app_handle.log_action(&format!("[JOB SUCCESS] Generation job {} completed. Output: {:?} Duration: {} ms", job_id, path, duration_ms.unwrap_or(0)));
            let _ = synthesis_repo::update_status(
                db,
                job_id,
                "completed",
                Some(path.to_string_lossy().as_ref()),
                None,
                duration_ms,
            )
            .await;
            crate::commands::status::emit_status_event(
                app_handle,
                crate::commands::status::StatusEvent::JobCompleted {
                    id: job_id.to_string(),
                },
            );
            let _ = app_handle.emit("generation_complete", crate::events::TaskEventPayload::<()> {
                task_id: job_id.to_string(),
                status: crate::events::TaskStatus::Success,
                progress: 100,
                message: Some("Completed".to_string()),
                data: None,
                error: None,
            });
        }
        Err(e) => {
            let err_msg = e.to_string();
            error!("Job {} failed: {}", job_id, err_msg);
            app_handle.log_action(&format!("[JOB ERROR] Generation job {} failed: {}", job_id, err_msg));
            let _ = synthesis_repo::update_status(
                db,
                job_id,
                "failed",
                None,
                Some(&err_msg),
                None,
            )
            .await;
            crate::commands::status::emit_status_event(
                app_handle,
                crate::commands::status::StatusEvent::JobFailed {
                    id: job_id.to_string(),
                    error: err_msg.clone(),
                },
            );
            let _ = app_handle.emit("generation_error", crate::events::TaskEventPayload::<()> {
                task_id: job_id.to_string(),
                status: crate::events::TaskStatus::Error,
                progress: 0,
                message: Some(err_msg.clone()),
                data: None,
                error: Some(err_msg.clone()),
            });
        }
    }
}

#[instrument(skip(db, client), fields(job_id = %job.id))]
async fn process_job(
    job: &GenerationJob,
    db: &SqlitePool,
    app_data_dir: PathBuf,
    client: &Client,
    sidecar_port: u16,
) -> anyhow::Result<(PathBuf, Option<i64>)> {
    debug!("Starting TTS inference via HTTP");
    let _ = synthesis_repo::update_status(db, &job.id, "running", None, None, None).await;

    let app_dir = app_data_dir.join("generations");
    tokio::fs::create_dir_all(&app_dir).await.ok();

    let out_path = app_dir.join(format!("{}.wav", job.id));

    // Wait a short moment to ensure server is ready (if it just started)
    // In a real app we'd have a retry or health check.

    let payload = job.to_tts_payload();

    info!("Sending generation request to Python server");

    let response = client
        .post(&format!("http://127.0.0.1:{}/generate", sidecar_port))
        .json(&payload)
        .send()
        .await?;

    if !response.status().is_success() {
        let err_text = response.text().await.unwrap_or_default();
        return Err(anyhow::anyhow!("Generation failed: {}", err_text));
    }

    let bytes = response.bytes().await?;
    let duration_ms = get_wav_duration_ms(&bytes);
    tokio::fs::write(&out_path, bytes).await?;

    info!("Generation completed successfully for job {}", job.id);
    Ok((out_path, duration_ms))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn test_get_wav_duration_ms_valid() {
        // Construct a mock WAV header
        // Byte rate is at offset 28 (4 bytes), Data size at offset 40 (4 bytes)
        let mut header = vec![0u8; 44];
        
        // Byte rate: 16000 bytes/sec
        header[28..32].copy_from_slice(&16000u32.to_le_bytes());
        // Data size: 32000 bytes (which should be exactly 2000 ms)
        header[40..44].copy_from_slice(&32000u32.to_le_bytes());

        let duration = get_wav_duration_ms(&header);
        assert_eq!(duration, Some(2000));
    }

    #[test]
    fn test_get_wav_duration_ms_invalid_len() {
        let header = vec![0u8; 20]; // Less than 44 bytes
        let duration = get_wav_duration_ms(&header);
        assert_eq!(duration, None);
    }

    #[test]
    fn test_get_wav_duration_ms_zero_rate() {
        let mut header = vec![0u8; 44];
        // Zero byte rate should not panic or divide by zero
        header[28..32].copy_from_slice(&0u32.to_le_bytes());
        header[40..44].copy_from_slice(&32000u32.to_le_bytes());

        let duration = get_wav_duration_ms(&header);
        assert_eq!(duration, None);
    }

    #[test]
    fn test_generation_job_to_tts_payload() {
        let job = GenerationJob {
            id: "job1".to_string(),
            profile_id: None,
            text: "Hello".to_string(),
            language: "en".to_string(),
            model_id: "omnivoice".to_string(),
            instruct: Some("speak fast".to_string()),
            ref_audio: Some("/ref.wav".to_string()),
            ref_text: Some("ref text".to_string()),
            additional_settings: AdditionalSettings {
                inference_steps: 20,
                guidance_scale: 3.5,
                speed: 1.2,
                duration: None,
                denoise: 0.8 != 0.0,
                preprocess_prompt: true,
                postprocess_output: true,
            },
        };

        let payload = job.to_tts_payload();
        let expected = json!({
            "text": "Hello",
            "language": "en",
            "ref_audio": "/ref.wav",
            "ref_text": "ref text",
            "instruct": "speak fast",
            "inference_steps": 20,
            "guidance_scale": 3.5,
            "speed": job.additional_settings.speed,
            "duration": null,
            "denoise": true,
            "preprocess_prompt": true,
            "postprocess_output": true
        });

        assert_eq!(payload, expected);
    }

    #[test]
    #[cfg(debug_assertions)]
    fn test_build_sidecar_cmd_debug_has_parent_pid() {
        let port = 8888;
        let cmd = super::build_sidecar_cmd_debug(port);
        let std_cmd = cmd.as_std();
        
        // Verify PARENT_PID is set to the current process ID
        let envs: std::collections::HashMap<_, _> = std_cmd.get_envs().collect();
        let expected_pid = std::process::id().to_string();
        
        let parent_pid_val = envs.get(std::ffi::OsStr::new("PARENT_PID"))
            .expect("PARENT_PID should be set")
            .expect("PARENT_PID should have a value")
            .to_str()
            .unwrap();
            
        assert_eq!(parent_pid_val, expected_pid);
    }
}
