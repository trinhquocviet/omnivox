use crate::db::models::{NewAudioProfile, AudioProfile, PaginatedResponse};
use anyhow::Result;
use chrono::Utc;
use sqlx::{SqlitePool, QueryBuilder, Sqlite};
use uuid::Uuid;

pub async fn list(
    pool: &SqlitePool,
    language: Option<&str>,
    cursor: Option<&str>,
    limit: Option<i32>,
) -> Result<PaginatedResponse<AudioProfile>> {
    let limit_val = limit.unwrap_or(12) + 1;
    let mut query_builder: QueryBuilder<Sqlite> = QueryBuilder::new("SELECT * FROM audio_profiles ");

    let mut has_where = false;
    if let Some(lang) = language {
        query_builder.push("WHERE language = ");
        query_builder.push_bind(lang);
        has_where = true;
    }

    if let Some(c) = cursor {
        if has_where {
            query_builder.push(" AND ");
        } else {
            query_builder.push("WHERE ");
        }
        query_builder.push("created_at < ");
        query_builder.push_bind(c);
    }

    query_builder.push(" ORDER BY created_at DESC LIMIT ");
    query_builder.push_bind(limit_val);

    let mut profiles = query_builder.build_query_as::<AudioProfile>().fetch_all(pool).await?;

    let has_more = profiles.len() as i32 == limit_val;
    if has_more {
        profiles.pop();
    }
    
    let next_cursor = profiles.last().map(|p| p.created_at.clone());

    Ok(PaginatedResponse {
        items: profiles,
        next_cursor,
        has_more,
    })
}

pub async fn create(pool: &SqlitePool, profile: &NewAudioProfile) -> Result<AudioProfile> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    let default_engine = profile
        .default_engine
        .clone()
        .unwrap_or_else(|| "omnivoice".to_string());

    let inserted = sqlx::query_as::<_, AudioProfile>(
        r#"
        INSERT INTO audio_profiles (
            id, title, description, language, ref_audio_path, ref_text, instruct, default_engine, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING *
        "#,
    )
    .bind(&id)
    .bind(&profile.title)
    .bind(&profile.description)
    .bind(&profile.language)
    .bind(&profile.ref_audio_path)
    .bind(&profile.ref_text)
    .bind(&profile.instruct)
    .bind(&default_engine)
    .bind(&now)
    .bind(&now)
    .fetch_one(pool)
    .await?;

    Ok(inserted)
}

pub async fn get(pool: &SqlitePool, id: &str) -> Result<Option<AudioProfile>> {
    let profile = sqlx::query_as::<_, AudioProfile>("SELECT * FROM audio_profiles WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?;

    Ok(profile)
}

pub async fn update(
    pool: &SqlitePool,
    id: &str,
    title: &str,
    description: Option<&str>,
    language: &str,
    ref_audio_path: &str,
    ref_text: &str,
    instruct: Option<&str>,
    default_engine: Option<&str>,
) -> Result<AudioProfile> {
    let now = Utc::now().to_rfc3339();
    let engine = default_engine.unwrap_or("omnivoice");

    let updated = sqlx::query_as::<_, AudioProfile>(
        r#"
        UPDATE audio_profiles
        SET title = ?, description = ?, language = ?, ref_audio_path = ?, ref_text = ?, instruct = ?, default_engine = ?, updated_at = ?
        WHERE id = ?
        RETURNING *
        "#,
    )
    .bind(title)
    .bind(description)
    .bind(language)
    .bind(ref_audio_path)
    .bind(ref_text)
    .bind(instruct)
    .bind(engine)
    .bind(now)
    .bind(id)
    .fetch_one(pool)
    .await?;

    Ok(updated)
}

pub async fn delete(pool: &SqlitePool, id: &str) -> Result<()> {
    sqlx::query("DELETE FROM audio_profiles WHERE id = ?")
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
    async fn test_profile_crud() -> Result<()> {
        let pool = init_test_db().await?;

        // 1. Create a profile
        let new_profile = NewAudioProfile {
            title: "Test Voice".to_string(),
            description: Some("A test description".to_string()),
            language: "en".to_string(),
            ref_audio_path: "/path/to/audio.wav".to_string(),
            ref_text: Some("Hello world".to_string()),
            instruct: Some("Speak softly".to_string()),
            default_engine: Some("omnivoice".to_string()),
        };

        let profile = create(&pool, &new_profile).await?;
        assert_eq!(profile.title, "Test Voice");
        assert_eq!(profile.language, "en");

        // 2. Get the profile
        let fetched = get(&pool, &profile.id).await?.expect("Profile should exist");
        assert_eq!(fetched.id, profile.id);

        // 3. List profiles
        let list_all = list(&pool, None, None, None).await?;
        assert_eq!(list_all.items.len(), 1);
        
        let list_en = list(&pool, Some("en"), None, None).await?;
        assert_eq!(list_en.items.len(), 1);
        
        let list_fr = list(&pool, Some("fr"), None, None).await?;
        assert_eq!(list_fr.items.len(), 0);

        // 4. Update the profile
        let updated = update(
            &pool,
            &profile.id,
            "Updated Voice",
            Some("New description"),
            "en",
            "/path/to/new_audio.wav",
            "Updated text",
            None,
            Some("engine2"),
        ).await?;
        assert_eq!(updated.title, "Updated Voice");
        assert_eq!(updated.instruct, None);
        assert_eq!(updated.default_engine, "engine2");

        // 5. Delete the profile
        delete(&pool, &profile.id).await?;
        let deleted = get(&pool, &profile.id).await?;
        assert!(deleted.is_none());

        Ok(())
    }
}
