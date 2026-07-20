use crate::api::models::DownloadEvent;
use anyhow::Result;
use sqlx::SqlitePool;
use tokio::sync::broadcast;

pub async fn download_model(
    model_id: String,
    repo_id: String,
    pool: SqlitePool,
    event_tx: broadcast::Sender<DownloadEvent>,
) -> Result<()> {
    let api = hf_hub::api::tokio::Api::new()?;
    let repo = api.model(repo_id.clone());

    // Get info about all files
    let info = repo.info().await?;
    let total_files = info.siblings.len() as f64;
    let mut downloaded_files = 0.0;

    // Let's notify that we're starting the download (0%)
    let _ = event_tx.send(DownloadEvent {
        id: model_id.clone(),
        progress: 0.0,
        status: "downloading".to_string(),
        local_path: None,
    });

    for sibling in info.siblings {
        // repo.get() will fetch the file and put it in the correct cache folder
        // with the blobs, refs, and snapshots structure.
        let _path = repo.get(&sibling.rfilename).await?;

        downloaded_files += 1.0;
        let progress_pct = downloaded_files / total_files;

        // Update DB
        let _ = sqlx::query("UPDATE models SET download_progress = ? WHERE id = ?")
            .bind(progress_pct)
            .bind(&model_id)
            .execute(&pool)
            .await;

        // Broadcast event
        let _ = event_tx.send(DownloadEvent {
            id: model_id.clone(),
            progress: progress_pct,
            status: "downloading".to_string(),
            local_path: None,
        });
    }

    // Once complete, find the actual base path for the repo in the cache
    let cache = hf_hub::Cache::default();
    let safe_repo_id = repo_id.replace("/", "--");
    let local_path_str = cache
        .path()
        .join(format!("models--{}", safe_repo_id))
        .to_string_lossy()
        .to_string();

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "UPDATE models SET status = 'downloaded', download_progress = 1.0, local_path = ?, downloaded_at = ? WHERE id = ?"
    )
    .bind(&local_path_str)
    .bind(now)
    .bind(&model_id)
    .execute(&pool).await?;

    let _ = event_tx.send(DownloadEvent {
        id: model_id.clone(),
        progress: 1.0,
        status: "downloaded".to_string(),
        local_path: Some(local_path_str),
    });

    Ok(())
}

use sqlx::Row;
use std::path::Path;

pub async fn sync_local_models(pool: &SqlitePool) -> Result<()> {
    // If the app crashed during download, reset stuck 'downloading' states
    // so the user can click download again to resume (hf-hub handles resuming natively)
    let _ = sqlx::query("UPDATE models SET status = 'not_downloaded', download_progress = NULL, local_path = NULL WHERE status = 'downloading'")
        .execute(pool)
        .await;

    let records =
        sqlx::query("SELECT id, local_path FROM models WHERE status = 'downloaded'")
            .fetch_all(pool)
            .await?;

    for record in records {
        let id: String = record.get("id");
        let local_path: Option<String> = record.get("local_path");

        if let Some(path_str) = local_path {
            if !Path::new(&path_str).exists() {
                log::info!(
                    "Model {} local path {} not found, resetting status in database",
                    id,
                    path_str
                );
                let _ = sqlx::query("UPDATE models SET status = 'not_downloaded', download_progress = NULL, local_path = NULL, downloaded_at = NULL WHERE id = ?")
                    .bind(id)
                    .execute(pool)
                    .await;
            }
        }
    }
    Ok(())
}
