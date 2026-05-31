pub mod api;
pub mod audio;
pub mod commands;
pub mod db;
pub mod services;

use poem::{listener::TcpListener, Server};
use std::net::SocketAddr;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            
            // Spawn Poem server on localhost:4892
            tauri::async_runtime::spawn(async move {
                let addr: SocketAddr = "127.0.0.1:4892".parse().unwrap();
                let router = api::setup_router();
                let server = Server::new(TcpListener::bind(addr));
                
                log::info!("Starting Poem server on {}", addr);
                if let Err(e) = server.run(router).await {
                    log::error!("Poem server error: {}", e);
                }
            });
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
