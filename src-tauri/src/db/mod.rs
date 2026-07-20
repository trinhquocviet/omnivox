pub mod models;
pub mod repos;

use anyhow::Result;
use sqlx::{sqlite::SqliteConnectOptions, SqlitePool};
use std::str::FromStr;
use tauri::Manager;

pub async fn init(app_handle: &tauri::AppHandle) -> Result<SqlitePool> {
    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .expect("Failed to get app data dir");
    if !app_data_dir.exists() {
        std::fs::create_dir_all(&app_data_dir)?;
    }

    let db_path = app_data_dir.join("omnivox.db");

    let db_url = format!("sqlite://{}?mode=rwc", db_path.display());

    let connect_options = SqliteConnectOptions::from_str(&db_url)?
        .create_if_missing(true)
        .journal_mode(sqlx::sqlite::SqliteJournalMode::Wal)
        .synchronous(sqlx::sqlite::SqliteSynchronous::Normal);

    // In sqlx 0.7/0.8 builder is created via SqlitePoolOptions
    let pool = sqlx::sqlite::SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(connect_options)
        .await?;

    sqlx::migrate!("./migrations").run(&pool).await?;

    Ok(pool)
}

#[cfg(test)]
pub mod test_utils {
    use sqlx::SqlitePool;
    use anyhow::Result;

    pub async fn init_test_db() -> Result<SqlitePool> {
        // Connect to an in-memory SQLite database
        let pool = SqlitePool::connect("sqlite::memory:").await?;
        
        // Run migrations to ensure schema is up to date
        sqlx::migrate!("./migrations").run(&pool).await?;
        
        Ok(pool)
    }
}

#[cfg(test)]
mod tests {
    use super::test_utils::*;
    
    #[tokio::test]
    async fn test_models_migration_applied() {
        let pool = init_test_db().await.expect("Failed to init test db");
        
        let row: (i64,) = sqlx::query_as("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='models'")
            .fetch_one(&pool)
            .await
            .expect("Failed to query sqlite_master");
            
        assert_eq!(row.0, 1, "models table should exist");
    }
}
