use anyhow::{anyhow, Result};
use reqwest::Client;
use sqlx::SqlitePool;


pub struct ModelService;

impl ModelService {
    pub async fn load_model(_id: &str, sidecar_port: u16) -> Result<()> {
        let client = Client::new();
        let res = client
            .post(&format!("http://127.0.0.1:{}/load", sidecar_port))
            .json(&serde_json::json!({}))
            .send()
            .await?;
            
        if !res.status().is_success() {
            return Err(anyhow!("Failed to load model in sidecar: {}", res.status()));
        }
        Ok(())
    }

    pub async fn unload_model(_id: &str, sidecar_port: u16) -> Result<()> {
        let client = Client::new();
        let res = client
            .post(&format!("http://127.0.0.1:{}/unload", sidecar_port))
            .send()
            .await?;
            
        if !res.status().is_success() {
            return Err(anyhow!("Failed to unload model in sidecar: {}", res.status()));
        }
        Ok(())
    }

    pub async fn delete_model(id: &str, repo_id: &str, sidecar_port: u16, pool: &SqlitePool) -> Result<()> {
        // Unload first (ignore error if not loaded)
        let _ = Self::unload_model(id, sidecar_port).await;

        // Find and delete the HF cache directory
        let cache = hf_hub::Cache::default();
        let safe_repo_id = repo_id.replace("/", "--");
        let local_path = cache.path().join(format!("models--{}", safe_repo_id));
        
        if local_path.exists() {
            std::fs::remove_dir_all(&local_path)?;
        }

        // Reset download status in database
        sqlx::query("UPDATE models SET status = 'not_downloaded', download_progress = NULL, local_path = NULL, downloaded_at = NULL WHERE id = ?")
            .bind(id)
            .execute(pool)
            .await?;
            
        // Delete active_model setting if it's this model
        sqlx::query("DELETE FROM app_settings WHERE key = 'active_model' AND value = ?")
            .bind(id)
            .execute(pool)
            .await?;

        Ok(())
    }
    
    pub async fn add_model(
        name: String,
        description: Option<String>,
        hf_link: String,
        pool: &sqlx::SqlitePool,
        _event_tx: tokio::sync::broadcast::Sender<crate::api::models::DownloadEvent>,
    ) -> Result<String> {
        let repo_id = hf_link.clone();
        
        let api = hf_hub::api::tokio::Api::new()?;
        let repo = api.model(repo_id.clone());
        let _info = repo.info().await.map_err(|_| anyhow!("Repository not found or invalid"))?;
        
        let id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query("INSERT INTO models (id, name, description, hf_link, created_at, is_locked) VALUES (?, ?, ?, ?, ?, 0)")
            .bind(&id)
            .bind(&name)
            .bind(&description)
            .bind(&hf_link)
            .bind(&now)
            .execute(pool)
            .await?;


        Ok(id)
    }

    pub async fn delete_model_from_db(id: &str, sidecar_port: u16, pool: &sqlx::SqlitePool) -> Result<()> {
        let hf_link: String = sqlx::query_scalar("SELECT hf_link FROM models WHERE id = ?")
            .bind(id)
            .fetch_one(pool)
            .await?;

        Self::delete_model(id, &hf_link, sidecar_port, pool).await?;

        // Note: BEFORE DELETE trigger protects locked models from being deleted
        sqlx::query("DELETE FROM models WHERE id = ?")
            .bind(id)
            .execute(pool)
            .await?;

        Ok(())
    }

    pub async fn check_updates(repo_id: &str) -> Result<bool> {
        let api = hf_hub::api::tokio::Api::new()?;
        let repo = api.model(repo_id.to_string());
        
        let info = repo.info().await?;
        let remote_sha = info.sha; 
        
        let cache = hf_hub::Cache::default();
        let safe_repo_id = repo_id.replace("/", "--");
        let local_path = cache.path().join(format!("models--{}", safe_repo_id)).join("refs").join("main");
        
        if local_path.exists() {
            let local_sha = std::fs::read_to_string(local_path)?.trim().to_string();
            // True if remote_sha is different from local_sha
            return Ok(remote_sha != local_sha);
        }
        
        Ok(false)
    }
}
