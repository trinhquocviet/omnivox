use crate::api::AppState;
use futures_util::StreamExt;
use reqwest::Client;
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, Emitter, Manager, State};
use tracing::info;

#[derive(Serialize)]
pub struct SystemStatus {
    pub db_ready: bool,
    pub server_ready: bool,
}

#[tauri::command]
pub async fn check_system_status(app_handle: AppHandle) -> Result<SystemStatus, String> {
    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .unwrap_or_else(|_| PathBuf::from("."));

    let db_path = app_data_dir.join("omnivox.db");
    let db_ready = db_path.exists();

    #[cfg(debug_assertions)]
    let server_ready = true;

    #[cfg(not(debug_assertions))]
    let server_ready = {
        let sidecar_dir = app_data_dir.join("sidecar");
        let server_bin = if cfg!(target_os = "windows") {
            sidecar_dir.join("omnivoice-server").join("omnivoice-server.exe")
        } else {
            sidecar_dir.join("omnivoice-server").join("omnivoice-server")
        };
        server_bin.exists()
    };

    Ok(SystemStatus {
        db_ready,
        server_ready,
    })
}

#[tauri::command]
pub async fn download_server(app_handle: AppHandle, _state: State<'_, AppState>) -> Result<(), String> {
    let version = app_handle.package_info().version.to_string();
    #[cfg(target_os = "windows")]
    let filename = "omnivoice-server.zip";
    #[cfg(not(target_os = "windows"))]
    let filename = "omnivoice-server.tar.gz";

    let url = format!(
        "https://github.com/trinhquocviet/omnivox/releases/download/v{}/{}",
        version, filename
    );
    
    info!("Starting download from {}", url);

    let client = Client::new();
    let res = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;

    if !res.status().is_success() {
        return Err(format!("Failed to download server: HTTP {}", res.status()));
    }

    let total_size = res.content_length().unwrap_or(0);
    let mut downloaded: u64 = 0;
    let mut stream = res.bytes_stream();

    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .unwrap_or_else(|_| PathBuf::from("."));
    let sidecar_dir = app_data_dir.join("sidecar");

    // Clean existing sidecar dir
    if sidecar_dir.exists() {
        tokio::fs::remove_dir_all(&sidecar_dir)
            .await
            .map_err(|e| e.to_string())?;
    }
    tokio::fs::create_dir_all(&sidecar_dir)
        .await
        .map_err(|e| e.to_string())?;

    let archive_path = sidecar_dir.join(filename);
    let mut file = tokio::fs::File::create(&archive_path)
        .await
        .map_err(|e| e.to_string())?;

    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| format!("Chunk error: {}", e))?;
        tokio::io::AsyncWriteExt::write_all(&mut file, &chunk)
            .await
            .map_err(|e| e.to_string())?;
        downloaded += chunk.len() as u64;

        if total_size > 0 {
            let progress = (downloaded as f64 / total_size as f64) * 100.0;
            let _ = app_handle.emit("download_server_progress", progress);
        }
    }
    
    // Explicitly sync and close before extracting
    tokio::io::AsyncWriteExt::flush(&mut file).await.map_err(|e| e.to_string())?;
    drop(file);

    info!("Download complete. Extracting...");
    let _ = app_handle.emit("download_server_progress", "extracting");

    // We can use std library or tokio::process to extract.
    // Given the architecture doc specified `tar` and `flate2`, let's do it natively using tokio::task::spawn_blocking.
    
    let archive_path_clone = archive_path.clone();
    let sidecar_dir_clone = sidecar_dir.clone();
    
    tokio::task::spawn_blocking(move || -> Result<(), String> {
        #[cfg(not(target_os = "windows"))]
        {
            let tar_gz = std::fs::File::open(&archive_path_clone).map_err(|e| e.to_string())?;
            let tar = flate2::read::GzDecoder::new(tar_gz);
            let mut archive = tar::Archive::new(tar);
            archive.unpack(&sidecar_dir_clone).map_err(|e| e.to_string())?;
        }

        #[cfg(target_os = "windows")]
        {
            let zip_file = std::fs::File::open(&archive_path_clone).map_err(|e| e.to_string())?;
            let mut archive = zip::ZipArchive::new(zip_file).map_err(|e| e.to_string())?;
            archive.extract(&sidecar_dir_clone).map_err(|e| e.to_string())?;
        }
        Ok(())
    }).await.map_err(|e| e.to_string())??;

    // Remove the archive
    tokio::fs::remove_file(&archive_path)
        .await
        .map_err(|e| e.to_string())?;

    info!("Extraction complete.");
    
    // Ensure binary is executable on Unix
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let server_bin = sidecar_dir.join("omnivoice-server").join("omnivoice-server");
        if server_bin.exists() {
            let mut perms = std::fs::metadata(&server_bin)
                .map_err(|e| e.to_string())?
                .permissions();
            perms.set_mode(0o755);
            std::fs::set_permissions(&server_bin, perms).map_err(|e| e.to_string())?;
        }
    }

    #[cfg(not(debug_assertions))]
    {
        let sidecar_port = _state.config.ports.sidecar;
        let sidecar_handle = _state.sidecar_handle.clone();
        let app_handle_clone = app_handle.clone();
        tauri::async_runtime::spawn(async move {
            crate::services::voice_service::spawn_sidecar_release(&app_handle_clone, sidecar_port, sidecar_handle).await;
        });
    }

    Ok(())
}

#[tauri::command]
pub async fn init_db_if_missing(_app_handle: AppHandle, _state: State<'_, AppState>) -> Result<(), String> {
    // We already do this in setup_app but if setup_app didn't init DB completely, 
    // we might need this. But actually, setup_app is blocked until `crate::db::init` completes. 
    // `crate::db::init` automatically creates the SQLite db file if it's missing!
    // So the DB is ALWAYS initialized on app startup!
    // We can just return Ok.
    info!("Database is automatically initialized by the backend on startup.");
    Ok(())
}

#[tauri::command]
pub async fn restart_app(app_handle: AppHandle) -> Result<(), String> {
    info!("Restarting app...");
    let current_exe = std::env::current_exe().map_err(|e| e.to_string())?;
    std::process::Command::new(current_exe)
        .spawn()
        .map_err(|e| e.to_string())?;
    app_handle.exit(0);
    Ok(())
}
