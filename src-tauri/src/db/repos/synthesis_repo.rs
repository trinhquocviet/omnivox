use anyhow::Result;
use sqlx::SqlitePool;

use crate::db::models::Generation;

pub async fn create_generation(
    pool: &SqlitePool,
    id: &str,
    profile_id: Option<&str>,
    profile_snapshot: &str,
    text: &str,
    language: &str,
    model_snapshot: &str,
    additional_settings: Option<&str>,
    name: Option<&str>,
) -> Result<Generation> {
    let now = chrono::Utc::now().to_rfc3339();
    
    let mut tx = pool.begin().await?;

    sqlx::query(
        r#"INSERT INTO generations
           (id, profile_snapshot, model_snapshot, additional_settings, status, created_at)
           VALUES (?, ?, ?, ?, 'pending', ?)"#,
    )
    .bind(id)
    .bind(profile_snapshot)
    .bind(model_snapshot)
    .bind(additional_settings)
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    let audio_id = format!("{}-audio", id);
    sqlx::query(
        r#"INSERT INTO audio_syntheses
           (id, generation_id, output_path, created_at, updated_at, name, text, language, status, profile_id)
           VALUES (?, ?, '', ?, ?, ?, ?, ?, 'pending', ?)"#,
    )
    .bind(&audio_id)
    .bind(id)
    .bind(&now)
    .bind(&now)
    .bind(name)
    .bind(text)
    .bind(language)
    .bind(profile_id)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    get_generation(pool, id).await
}

pub async fn regenerate_synthesis(
    pool: &SqlitePool,
    new_generation_id: &str,
    audio_synthesis_id: &str,
    profile_snapshot: &str,
    _text: &str,
    _language: &str,
    model_snapshot: &str,
    additional_settings: Option<&str>,
) -> Result<Generation> {
    let now = chrono::Utc::now().to_rfc3339();
    let mut tx = pool.begin().await?;

    // Create new generation
    sqlx::query(
        r#"INSERT INTO generations
           (id, profile_snapshot, model_snapshot, additional_settings, status, created_at)
           VALUES (?, ?, ?, ?, 'pending', ?)"#,
    )
    .bind(new_generation_id)
    .bind(profile_snapshot)
    .bind(model_snapshot)
    .bind(additional_settings)
    .bind(&now)
    .execute(&mut *tx)
    .await?;

    // Link existing audio synthesis to new generation
    // We only update 'updated_at', keeping 'created_at' intact.
    let update_result = sqlx::query(
        r#"UPDATE audio_syntheses
           SET generation_id = ?, status = 'pending', updated_at = ?
           WHERE id = ?"#,
    )
    .bind(new_generation_id)
    .bind(&now)
    .bind(audio_synthesis_id)
    .execute(&mut *tx)
    .await?;

    if update_result.rows_affected() == 0 {
        return Err(anyhow::anyhow!("Audio synthesis not found"));
    }

    tx.commit().await?;

    get_generation(pool, new_generation_id).await
}

pub async fn get_generation(pool: &SqlitePool, id: &str) -> Result<Generation> {
    let row =
        sqlx::query_as::<_, Generation>("SELECT * FROM generations WHERE id = ?")
            .bind(id)
            .fetch_one(pool)
            .await?;
    Ok(row)
}

pub async fn list_generations(pool: &SqlitePool, cursor: Option<String>, limit: Option<i32>) -> Result<Vec<Generation>> {
    let limit_val = limit.unwrap_or(12) + 1;
    let rows = if let Some(c) = cursor {
        sqlx::query_as::<_, Generation>(
            "SELECT * FROM generations WHERE created_at < ? ORDER BY created_at DESC LIMIT ?",
        )
        .bind(c)
        .bind(limit_val)
        .fetch_all(pool)
        .await?
    } else {
        sqlx::query_as::<_, Generation>(
            "SELECT * FROM generations ORDER BY created_at DESC LIMIT ?",
        )
        .bind(limit_val)
        .fetch_all(pool)
        .await?
    };
    Ok(rows)
}

#[derive(sqlx::FromRow)]
struct JoinedAudioSynthesis {
    id: String,
    generation_id: String,
    output_path: String,
    created_at: String,
    updated_at: String,
    name: Option<String>,
    text: String,
    language: String,
    status: String,
    profile_id: Option<String>,
    
    g_id: String,
    g_profile_snapshot: String,
    g_model_snapshot: String,
    g_additional_settings: Option<String>,
    g_status: String,
    g_error_message: Option<String>,
    g_duration_ms: Option<i64>,
    g_created_at: String,
    g_completed_at: Option<String>,
    story_id: Option<String>,
}

impl Into<crate::db::models::AudioSynthesisResponse> for JoinedAudioSynthesis {
    fn into(self) -> crate::db::models::AudioSynthesisResponse {
        crate::db::models::AudioSynthesisResponse {
            audio_synthesis: crate::db::models::AudioSynthesis {
                id: self.id,
                generation_id: self.generation_id,
                output_path: self.output_path,
                created_at: self.created_at,
                updated_at: self.updated_at,
                name: self.name,
                text: self.text,
                language: self.language,
                status: self.status,
                profile_id: self.profile_id,
            },
            generation: crate::db::models::Generation {
                id: self.g_id,
                profile_snapshot: self.g_profile_snapshot,
                model_snapshot: self.g_model_snapshot,
                additional_settings: self.g_additional_settings,
                status: self.g_status,
                error_message: self.g_error_message,
                duration_ms: self.g_duration_ms,
                created_at: self.g_created_at,
                completed_at: self.g_completed_at,
            },
            story_id: self.story_id,
        }
    }
}

pub async fn get_audio_synthesis(pool: &SqlitePool, id: &str) -> Result<crate::db::models::AudioSynthesisResponse> {
    let row: JoinedAudioSynthesis =
        sqlx::query_as(
            r#"SELECT 
               a.id, a.generation_id, a.output_path, 
               a.created_at, a.updated_at, a.name, a.text, a.language, 
               a.status, a.profile_id,
               g.id as g_id, g.profile_snapshot as g_profile_snapshot, g.model_snapshot as g_model_snapshot, 
               g.additional_settings as g_additional_settings, g.status as g_status, g.error_message as g_error_message, g.duration_ms as g_duration_ms, g.created_at as g_created_at, g.completed_at as g_completed_at,
               sr.story_id
               FROM audio_syntheses a
               JOIN generations g ON a.generation_id = g.id
               LEFT JOIN story_resources sr ON sr.audio_synthesis_id = a.id
               WHERE a.id = ?"#
        )
            .bind(id)
            .fetch_one(pool)
            .await?;
    Ok(row.into())
}

pub async fn get_audio_synthesis_by_generation_id(pool: &SqlitePool, generation_id: &str) -> Result<crate::db::models::AudioSynthesisResponse> {
    let row: JoinedAudioSynthesis =
        sqlx::query_as(
            r#"SELECT 
               a.id, a.generation_id, a.output_path, 
               a.created_at, a.updated_at, a.name, a.text, a.language, 
               a.status, a.profile_id,
               g.id as g_id, g.profile_snapshot as g_profile_snapshot, g.model_snapshot as g_model_snapshot, 
               g.additional_settings as g_additional_settings, g.status as g_status, g.error_message as g_error_message, g.duration_ms as g_duration_ms, g.created_at as g_created_at, g.completed_at as g_completed_at,
               sr.story_id
               FROM audio_syntheses a
               JOIN generations g ON a.generation_id = g.id
               LEFT JOIN story_resources sr ON sr.audio_synthesis_id = a.id
               WHERE g.id = ?"#
        )
            .bind(generation_id)
            .fetch_one(pool)
            .await?;
    Ok(row.into())
}

pub async fn list_audio_syntheses(pool: &SqlitePool, cursor: Option<String>, limit: Option<i32>) -> Result<Vec<crate::db::models::AudioSynthesisResponse>> {
    let limit_val = limit.unwrap_or(12) + 1;
    let query = r#"SELECT 
               a.id, a.generation_id, a.output_path, 
               a.created_at, a.updated_at, a.name, a.text, a.language, 
               a.status, a.profile_id,
               g.id as g_id, g.profile_snapshot as g_profile_snapshot, g.model_snapshot as g_model_snapshot, 
               g.additional_settings as g_additional_settings, g.status as g_status, g.error_message as g_error_message, g.duration_ms as g_duration_ms, g.created_at as g_created_at, g.completed_at as g_completed_at,
               sr.story_id
               FROM audio_syntheses a
               JOIN generations g ON a.generation_id = g.id
               LEFT JOIN story_resources sr ON sr.audio_synthesis_id = a.id"#;
               
    let rows: Vec<JoinedAudioSynthesis> = if let Some(c) = cursor {
        sqlx::query_as(
            &format!("{} WHERE a.created_at < ? ORDER BY a.created_at DESC LIMIT ?", query)
        )
        .bind(c)
        .bind(limit_val)
        .fetch_all(pool)
        .await?
    } else {
        sqlx::query_as(
            &format!("{} ORDER BY a.created_at DESC LIMIT ?", query)
        )
        .bind(limit_val)
        .fetch_all(pool)
        .await?
    };
    
    Ok(rows.into_iter().map(|row| row.into()).collect())
}

pub async fn update_status(
    pool: &SqlitePool,
    id: &str,
    status: &str,
    output_path: Option<&str>,
    error_message: Option<&str>,
    duration_ms: Option<i64>,
) -> Result<()> {
    let now = chrono::Utc::now().to_rfc3339();
    let mut tx = pool.begin().await?;

    if status == "completed" {
        sqlx::query(
            "UPDATE generations SET status = ?, error_message = ?, duration_ms = ?, completed_at = ? WHERE id = ?"
        )
        .bind(status)
        .bind(error_message)
        .bind(duration_ms)
        .bind(&now)
        .bind(id)
        .execute(&mut *tx)
        .await?;

        if let Some(path) = output_path {
            sqlx::query(
                "UPDATE audio_syntheses SET status = ?, output_path = ?, updated_at = ? WHERE generation_id = ?"
            )
            .bind(status)
            .bind(path)
            .bind(&now)
            .bind(id)
            .execute(&mut *tx)
            .await?;
        }
    } else {
        sqlx::query(
            "UPDATE generations SET status = ?, error_message = ?, duration_ms = ? WHERE id = ?"
        )
        .bind(status)
        .bind(error_message)
        .bind(duration_ms)
        .bind(id)
        .execute(&mut *tx)
        .await?;
        
        sqlx::query(
            "UPDATE audio_syntheses SET status = ?, updated_at = ? WHERE generation_id = ?"
        )
        .bind(status)
        .bind(&now)
        .bind(id)
        .execute(&mut *tx)
        .await?;
    }
    tx.commit().await?;
    Ok(())
}

pub async fn delete_generation(pool: &SqlitePool, id: &str) -> Result<()> {
    // We should delete audio_syntheses which cascades to generations, OR just delete audio_syntheses
    // since we own it. Actually, deleting generation might cascade to audio_syntheses depending on schema.
    // Wait, the schema says: FOREIGN KEY (generation_id) REFERENCES generations(id) ON DELETE CASCADE
    // Wait no, earlier I created the schema where audio_syntheses REFERENCES generations ON DELETE CASCADE,
    // so deleting generations deletes audio_syntheses.
    sqlx::query("DELETE FROM generations WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::test_utils::init_test_db;

    #[tokio::test]
    async fn test_generation_crud() -> Result<()> {
        let pool = init_test_db().await?;

        let gen = create_generation(
            &pool, "gen_123", None, "snapshot_data", "Hello world", "en", "omnivoice", None, None
        ).await?;
        assert_eq!(gen.status, "pending");

        update_status(&pool, "gen_123", "running", None, None, None).await?;
        
        update_status(&pool, "gen_123", "completed", Some("/path/to/output.wav"), None, Some(1500)).await?;
        
        let completed = get_generation(&pool, "gen_123").await?;
        assert_eq!(completed.status, "completed");

        let audios = list_audio_syntheses(&pool, None, None).await?;
        assert_eq!(audios.len(), 1);
        let audio = &audios[0];
        assert_eq!(audio.audio_synthesis.status, "completed");
        assert_eq!(audio.audio_synthesis.output_path, "/path/to/output.wav");

        delete_generation(&pool, "gen_123").await?;
        Ok(())
    }

    #[tokio::test]
    async fn test_regenerate_synthesis_success() -> Result<()> {
        let pool = init_test_db().await?;

        // Create initial generation
        let gen = create_generation(
            &pool, "gen_original", None, "snapshot_data", "Hello world", "en", "omnivoice", None, None
        ).await?;
        assert_eq!(gen.status, "pending");

        // Now regenerate it
        let regen = regenerate_synthesis(
            &pool,
            "gen_new",
            "gen_original-audio", // The synthesis ID
            "snapshot_data_new",
            "Hello world",
            "en",
            "omnivoice_new",
            None,
        ).await?;
        assert_eq!(regen.status, "pending");

        // Verify that the new generation is attached to the old synthesis
        let audios = list_audio_syntheses(&pool, None, None).await?;
        assert_eq!(audios.len(), 1); // Should still be 1 synthesis
        let audio = &audios[0];
        assert_eq!(audio.audio_synthesis.generation_id, "gen_new"); // updated to new gen
        
        Ok(())
    }

    #[tokio::test]
    async fn test_regenerate_synthesis_not_found() {
        let pool = init_test_db().await.unwrap();

        let result = regenerate_synthesis(
            &pool,
            "gen_new",
            "nonexistent-audio", // non-existent synthesis ID
            "snapshot",
            "text",
            "en",
            "model",
            None,
        ).await;

        assert!(result.is_err());
    }
}
