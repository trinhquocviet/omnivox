pub mod api;
pub mod audio;
pub mod commands;
pub mod db;
pub mod services;
pub mod events;
pub mod logger;

#[derive(serde::Deserialize, Clone)]
pub struct OmnivoxConfigPorts {
    pub frontend: u16,
    pub backend: u16,
    pub sidecar: u16,
}

#[derive(serde::Deserialize, Clone)]
pub struct OmnivoxConfig {
    pub ports: OmnivoxConfigPorts,
}

impl Default for OmnivoxConfig {
    fn default() -> Self {
        serde_json::from_str(include_str!("../../omnivox.config.json"))
            .expect("Failed to parse omnivox.config.json")
    }
}

use poem::{listener::TcpListener, Server};
use std::net::SocketAddr;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_shell::init())
        .setup(setup_app)
        .invoke_handler(tauri::generate_handler![
            commands::profiles::get_profiles,
            commands::profiles::get_profile,
            commands::profiles::create_profile,
            commands::profiles::update_profile,
            commands::profiles::delete_profile,
            commands::audio::read_audio_file,
            commands::audio::get_audio_duration_ms,
            commands::status::get_app_status,
            commands::status::load_omnivoice,
            commands::status::unload_omnivoice,
            commands::status::get_sidecar_status,
            commands::status::get_models,
            commands::syntheses::get_generations,
            commands::syntheses::get_audio_syntheses,
            commands::syntheses::create_audio_synthesis,
            commands::syntheses::regenerate_audio_synthesis,
            commands::syntheses::get_audio_synthesis_by_id,
            commands::syntheses::delete_audio_synthesis,
            commands::syntheses::cancel_audio_synthesis,
            commands::syntheses::get_audio_syntheses_alias,
            commands::syntheses::delete_audio_synthesis_alias,
            commands::syntheses::cancel_audio_synthesis_alias,
            commands::syntheses::download_audio_synthesis,
            commands::models::add_model,
            commands::models::delete_model,
            commands::models::get_models_list,
            commands::stories::get_stories,
            commands::stories::create_story,
            commands::stories::get_story,
            commands::stories::update_story,
            commands::stories::delete_story,
            commands::stories::add_story_clip,
            commands::stories::remove_story_clip,
            commands::stories::reorder_story_clips,
            commands::stories::build_story,
            commands::stories::export_story,
            commands::stories::get_story_resources,
            commands::stories::add_story_resource,
            commands::stories::remove_story_resource,
            commands::logger::track_action,
            commands::logger::get_initial_logs,
            commands::setup::check_system_status,
            commands::setup::download_server,
            commands::setup::init_db_if_missing,
            commands::setup::restart_app,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| match event {
            tauri::RunEvent::Exit => {
                let state = app_handle.state::<crate::api::AppState>();
                let sidecar_handle = state.sidecar_handle.clone();
                let sidecar_port = state.config.ports.sidecar;
                
                tauri::async_runtime::block_on(async move {
                    crate::services::voice_service::shutdown_sidecar(sidecar_handle, sidecar_port).await;
                });
            }
            _ => {}
        });
}

fn setup_app(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    if cfg!(debug_assertions) {
        app.handle().plugin(
            tauri_plugin_log::Builder::default()
                .level(log::LevelFilter::Info)
                .build(),
        )?;
    }

    let app_handle = app.handle().clone();

    // Initialize database
    let pool = tauri::async_runtime::block_on(async {
        let pool = crate::db::init(&app_handle)
            .await
            .expect("Failed to initialize database");
        if let Err(e) = crate::services::downloader::sync_local_models(&pool).await {
            log::warn!("Failed to sync local models: {}", e);
        }
        pool
    });

    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .unwrap_or_else(|_| std::path::PathBuf::from("."));

    // Create broadcast channels
    let (event_tx, _) = tokio::sync::broadcast::channel(100);

    let config = OmnivoxConfig::default();

    // Start python server
    let sidecar_handle = crate::services::voice_service::start_server(app_handle.clone(), config.ports.sidecar);

    // Create voice queue
    let voice_queue = crate::services::voice_service::start_queue(
        pool.clone(),
        app_data_dir,
        2,
        app_handle.clone(),
        config.ports.sidecar,
    );

    let app_handle_clone = app_handle.clone();
    let mut event_rx = event_tx.subscribe();

    let state = crate::api::AppState {
        pool,
        event_tx,
        app_handle: app_handle.clone(),
        voice_queue,
        sidecar_handle,
        config: config.clone(),
    };

    app.manage(state.clone());
    app.manage(crate::logger::LoggerState::new());

    tauri::async_runtime::spawn(async move {
        use tauri::Emitter;
        while let Ok(event) = event_rx.recv().await {
            let _ = app_handle_clone.emit("model_progress", event);
        }
    });

    // Spawn Poem server
    let poem_port = config.ports.backend;
    tauri::async_runtime::spawn(async move {
        let addr: SocketAddr = format!("127.0.0.1:{}", poem_port).parse().unwrap();
        let router = crate::api::setup_router(state);
        let server = Server::new(TcpListener::bind(addr));

        log::info!("Starting Poem server on {}", addr);
        if let Err(e) = server.run(router).await {
            log::error!("Poem server error: {}", e);
        }
    });

    Ok(())
}
