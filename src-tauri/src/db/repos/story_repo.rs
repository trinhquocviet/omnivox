use crate::db::models::{NewStory, NewStoryClip, NewStoryResource, Story, StoryClip, StoryResource};
use anyhow::Result;
use chrono::Utc;
use sqlx::SqlitePool;
use uuid::Uuid;

pub async fn list(pool: &SqlitePool, cursor: Option<String>, limit: Option<i32>) -> Result<Vec<Story>> {
    let limit_val = limit.unwrap_or(12) + 1;
    let stories = if let Some(c) = cursor {
        sqlx::query_as::<_, Story>("SELECT * FROM stories WHERE created_at < ? ORDER BY created_at DESC LIMIT ?")
            .bind(c)
            .bind(limit_val)
            .fetch_all(pool)
            .await?
    } else {
        sqlx::query_as::<_, Story>("SELECT * FROM stories ORDER BY created_at DESC LIMIT ?")
            .bind(limit_val)
            .fetch_all(pool)
            .await?
    };
    Ok(stories)
}

pub async fn create(pool: &SqlitePool, story: &NewStory) -> Result<Story> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    let inserted = sqlx::query_as::<_, Story>(
        r#"
        INSERT INTO stories (
            id, title, description, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?)
        RETURNING *
        "#,
    )
    .bind(&id)
    .bind(&story.title)
    .bind(&story.description)
    .bind(&now)
    .bind(&now)
    .fetch_one(pool)
    .await?;

    Ok(inserted)
}

pub async fn get(pool: &SqlitePool, id: &str) -> Result<Option<Story>> {
    let story = sqlx::query_as::<_, Story>("SELECT * FROM stories WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?;
    Ok(story)
}

pub async fn update(
    pool: &SqlitePool,
    id: &str,
    title: &str,
    description: Option<&str>,
) -> Result<Story> {
    let now = Utc::now().to_rfc3339();

    let updated = sqlx::query_as::<_, Story>(
        r#"
        UPDATE stories
        SET title = ?, description = ?, updated_at = ?
        WHERE id = ?
        RETURNING *
        "#,
    )
    .bind(title)
    .bind(description)
    .bind(&now)
    .bind(id)
    .fetch_one(pool)
    .await?;

    Ok(updated)
}

pub async fn update_built_audio(pool: &SqlitePool, id: &str, path: &str) -> Result<()> {
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE stories
        SET built_audio_path = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(path)
    .bind(&now)
    .bind(id)
    .execute(pool)
    .await?;

    Ok(())
}

pub async fn delete(pool: &SqlitePool, id: &str) -> Result<()> {
    sqlx::query("DELETE FROM stories WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn get_clips(pool: &SqlitePool, story_id: &str) -> Result<Vec<StoryClip>> {
    let clips = sqlx::query_as::<_, StoryClip>(
        "SELECT * FROM story_clips WHERE story_id = ? ORDER BY position ASC",
    )
    .bind(story_id)
    .fetch_all(pool)
    .await?;
    Ok(clips)
}

pub async fn add_clip(pool: &SqlitePool, story_id: &str, clip: &NewStoryClip) -> Result<StoryClip> {
    let id = Uuid::new_v4().to_string();

    let inserted = sqlx::query_as::<_, StoryClip>(
        r#"
        INSERT INTO story_clips (
            id, story_id, audio_synthesis_id, position, gap_ms, trim_start_ms, trim_end_ms
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        RETURNING *
        "#,
    )
    .bind(&id)
    .bind(story_id)
    .bind(&clip.audio_synthesis_id)
    .bind(clip.position)
    .bind(clip.gap_ms)
    .bind(clip.trim_start_ms)
    .bind(clip.trim_end_ms)
    .fetch_one(pool)
    .await?;

    // Update story updated_at
    sqlx::query("UPDATE stories SET updated_at = ? WHERE id = ?")
        .bind(Utc::now().to_rfc3339())
        .bind(story_id)
        .execute(pool)
        .await?;

    Ok(inserted)
}

pub async fn remove_clip(pool: &SqlitePool, story_id: &str, clip_id: &str) -> Result<()> {
    sqlx::query("DELETE FROM story_clips WHERE id = ? AND story_id = ?")
        .bind(clip_id)
        .bind(story_id)
        .execute(pool)
        .await?;

    // Update story updated_at
    sqlx::query("UPDATE stories SET updated_at = ? WHERE id = ?")
        .bind(Utc::now().to_rfc3339())
        .bind(story_id)
        .execute(pool)
        .await?;

    Ok(())
}

#[derive(Debug, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipReorderParams {
    pub id: String,
    pub position: i64,
    #[serde(default)]
    pub gap_ms: Option<i64>,
    #[serde(default)]
    pub trim_start_ms: Option<i64>,
    #[serde(default)]
    pub trim_end_ms: Option<i64>,
}

pub async fn reorder_clips(
    pool: &SqlitePool,
    story_id: &str,
    clips: &[ClipReorderParams],
) -> Result<()> {
    let mut tx = pool.begin().await?;

    // First pass: temporarily set positions to a large negative number to avoid UNIQUE constraint violations
    for clip in clips {
        sqlx::query("UPDATE story_clips SET position = -position - 10000 WHERE id = ? AND story_id = ?")
            .bind(&clip.id)
            .bind(story_id)
            .execute(&mut *tx)
            .await?;
    }

    for clip in clips {
        let gap = clip.gap_ms.unwrap_or(0);
        let trim_start = clip.trim_start_ms.unwrap_or(0);
        let trim_end = clip.trim_end_ms.unwrap_or(0);

        sqlx::query(
            "UPDATE story_clips SET position = ?, gap_ms = ?, trim_start_ms = ?, trim_end_ms = ? WHERE id = ? AND story_id = ?",
        )
        .bind(clip.position)
        .bind(gap)
        .bind(trim_start)
        .bind(trim_end)
        .bind(&clip.id)
        .bind(story_id)
        .execute(&mut *tx)
        .await?;
    }

    // Update story updated_at
    sqlx::query("UPDATE stories SET updated_at = ? WHERE id = ?")
        .bind(Utc::now().to_rfc3339())
        .bind(story_id)
        .execute(&mut *tx)
        .await?;

    tx.commit().await?;
    Ok(())
}

pub async fn add_story_resource(
    pool: &SqlitePool,
    story_id: &str,
    resource: &NewStoryResource,
) -> Result<StoryResource> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    let inserted = sqlx::query_as::<_, StoryResource>(
        r#"
        INSERT INTO story_resources (
            id, story_id, audio_synthesis_id, name, created_at
        )
        VALUES (?, ?, ?, ?, ?)
        RETURNING *
        "#,
    )
    .bind(&id)
    .bind(story_id)
    .bind(&resource.audio_synthesis_id)
    .bind(&resource.name)
    .bind(&now)
    .fetch_one(pool)
    .await?;

    Ok(inserted)
}

pub async fn remove_story_resource(
    pool: &SqlitePool,
    story_id: &str,
    audio_synthesis_id: &str,
) -> Result<()> {
    // Delete from story_resources
    sqlx::query("DELETE FROM story_resources WHERE story_id = ? AND audio_synthesis_id = ?")
        .bind(story_id)
        .bind(audio_synthesis_id)
        .execute(pool)
        .await?;

    Ok(())
}

#[derive(Debug, sqlx::FromRow)]
struct JoinedStoryResource {
    // StoryResource fields
    sr_id: String,
    sr_story_id: String,
    sr_audio_synthesis_id: String,
    sr_name: String,
    sr_created_at: String,
    
    // AudioSynthesis fields (nullable if missing, but should exist due to LEFT JOIN or INNER JOIN)
    a_id: Option<String>,
    a_generation_id: Option<String>,
    a_output_path: Option<String>,
    a_created_at: Option<String>,
    a_updated_at: Option<String>,
    a_name: Option<String>,
    a_text: Option<String>,
    a_language: Option<String>,
    a_status: Option<String>,
    a_profile_id: Option<String>,
    
    // Generation fields
    g_id: Option<String>,
    g_profile_snapshot: Option<String>,
    g_model_snapshot: Option<String>,
    g_additional_settings: Option<String>,
    g_status: Option<String>,
    g_error_message: Option<String>,
    g_duration_ms: Option<i64>,
    g_created_at: Option<String>,
    g_completed_at: Option<String>,
}

impl Into<crate::db::models::StoryResourceResponse> for JoinedStoryResource {
    fn into(self) -> crate::db::models::StoryResourceResponse {
        let synthesis = if let (
            Some(a_id), Some(a_generation_id), Some(a_output_path), 
            Some(a_created_at), Some(a_updated_at), Some(a_text), 
            Some(a_language), Some(a_status),
            Some(g_id), Some(g_profile_snapshot), Some(g_model_snapshot), 
            Some(g_status), Some(g_created_at)
        ) = (
            self.a_id, self.a_generation_id, self.a_output_path,
            self.a_created_at, self.a_updated_at, self.a_text,
            self.a_language, self.a_status,
            self.g_id, self.g_profile_snapshot, self.g_model_snapshot,
            self.g_status, self.g_created_at
        ) {
            Some(crate::db::models::AudioSynthesisResponse {
                audio_synthesis: crate::db::models::AudioSynthesis {
                    id: a_id,
                    generation_id: a_generation_id,
                    output_path: a_output_path,
                    created_at: a_created_at,
                    updated_at: a_updated_at,
                    name: self.a_name,
                    text: a_text,
                    language: a_language,
                    status: a_status,
                    profile_id: self.a_profile_id,
                },
                generation: crate::db::models::Generation {
                    id: g_id,
                    profile_snapshot: g_profile_snapshot,
                    model_snapshot: g_model_snapshot,
                    additional_settings: self.g_additional_settings,
                    status: g_status,
                    error_message: self.g_error_message,
                    duration_ms: self.g_duration_ms,
                    created_at: g_created_at,
                    completed_at: self.g_completed_at,
                },
                story_id: Some(self.sr_story_id.clone()),
            })
        } else {
            None
        };

        crate::db::models::StoryResourceResponse {
            resource: crate::db::models::StoryResource {
                id: self.sr_id,
                story_id: self.sr_story_id,
                audio_synthesis_id: self.sr_audio_synthesis_id,
                name: self.sr_name,
                created_at: self.sr_created_at,
            },
            synthesis,
        }
    }
}

pub async fn get_story_resources(
    pool: &SqlitePool,
    story_id: &str,
) -> Result<Vec<crate::db::models::StoryResourceResponse>> {
    let rows: Vec<JoinedStoryResource> = sqlx::query_as(
        r#"
        SELECT 
            sr.id as sr_id, sr.story_id as sr_story_id, sr.audio_synthesis_id as sr_audio_synthesis_id, 
            sr.name as sr_name, sr.created_at as sr_created_at,
            
            a.id as a_id, a.generation_id as a_generation_id, a.output_path as a_output_path, 
            a.created_at as a_created_at, a.updated_at as a_updated_at, a.name as a_name, 
            a.text as a_text, a.language as a_language, a.status as a_status, a.profile_id as a_profile_id,
            
            g.id as g_id, g.profile_snapshot as g_profile_snapshot, g.model_snapshot as g_model_snapshot, 
            g.additional_settings as g_additional_settings, g.status as g_status, g.error_message as g_error_message, 
            g.duration_ms as g_duration_ms, g.created_at as g_created_at, g.completed_at as g_completed_at
            
        FROM story_resources sr
        LEFT JOIN audio_syntheses a ON sr.audio_synthesis_id = a.id
        LEFT JOIN generations g ON a.generation_id = g.id
        WHERE sr.story_id = ? 
        ORDER BY sr.created_at DESC
        "#,
    )
    .bind(story_id)
    .fetch_all(pool)
    .await?;

    let resources = rows.into_iter().map(|r| r.into()).collect();
    Ok(resources)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::test_utils::init_test_db;

    #[tokio::test]
    async fn test_story_crud() -> Result<()> {
        let pool = init_test_db().await?;

        // 1. Create Story
        let new_story = NewStory {
            title: "My Story".to_string(),
            description: Some("Once upon a time...".to_string()),
        };
        let story = create(&pool, &new_story).await?;
        assert_eq!(story.title, "My Story");
        assert_eq!(story.description.as_deref(), Some("Once upon a time..."));

        // 2. Get Story
        let fetched = get(&pool, &story.id).await?.expect("Story should exist");
        assert_eq!(fetched.id, story.id);

        // 3. List Stories
        let list_all = list(&pool, None, None).await?;
        assert_eq!(list_all.len(), 1);

        // 4. Update Story
        let updated = update(&pool, &story.id, "Updated Story", None).await?;
        assert_eq!(updated.title, "Updated Story");
        assert!(updated.description.is_none());

        // 5. Update Built Audio
        update_built_audio(&pool, &story.id, "/path/to/built.wav").await?;
        let fetched_after_audio = get(&pool, &story.id).await?.unwrap();
        assert_eq!(fetched_after_audio.built_audio_path.as_deref(), Some("/path/to/built.wav"));

        // 6. Delete Story
        delete(&pool, &story.id).await?;
        let deleted = get(&pool, &story.id).await?;
        assert!(deleted.is_none());

        Ok(())
    }

    #[tokio::test]
    async fn test_story_clips() -> Result<()> {
        let pool = init_test_db().await?;

        // Create a story
        let new_story = NewStory {
            title: "Clip Story".to_string(),
            description: None,
        };
        let story = create(&pool, &new_story).await?;

        crate::db::repos::synthesis_repo::create_generation(
            &pool,
            "gen_1",
            None,
            "snap",
            "text",
            "en",
            "engine",
            None,
            None,
        ).await?;

        crate::db::repos::synthesis_repo::create_generation(
            &pool,
            "gen_2",
            None,
            "snap",
            "text",
            "en",
            "engine",
            None,
            None,
        ).await?;

        // 1. Add Clip
        let new_clip1 = NewStoryClip {
            audio_synthesis_id: "gen_1-audio".to_string(),
            position: 1,
            gap_ms: 0,
            trim_start_ms: 100,
            trim_end_ms: 500,
        };
        let clip1 = add_clip(&pool, &story.id, &new_clip1).await?;
        assert_eq!(clip1.audio_synthesis_id, "gen_1-audio");

        let new_clip2 = NewStoryClip {
            audio_synthesis_id: "gen_2-audio".to_string(),
            position: 2,
            gap_ms: 100,
            trim_start_ms: 0,
            trim_end_ms: 0,
        };
        let clip2 = add_clip(&pool, &story.id, &new_clip2).await?;
        assert_eq!(clip2.audio_synthesis_id, "gen_2-audio");

        // 2. Get Clips
        let clips = get_clips(&pool, &story.id).await?;
        assert_eq!(clips.len(), 2);
        assert_eq!(clips[0].position, 1);
        assert_eq!(clips[1].position, 2);

        // 3. Reorder Clips
        let reorder_params = vec![
            ClipReorderParams {
                id: clip2.id.clone(),
                position: 1,
                gap_ms: None,
                trim_start_ms: Some(10),
                trim_end_ms: None,
            },
            ClipReorderParams {
                id: clip1.id.clone(),
                position: 2,
                gap_ms: Some(50),
                trim_start_ms: None,
                trim_end_ms: None,
            },
        ];
        reorder_clips(&pool, &story.id, &reorder_params).await?;

        let reordered = get_clips(&pool, &story.id).await?;
        assert_eq!(reordered[0].id, clip2.id); // position 1 is now clip2
        assert_eq!(reordered[1].id, clip1.id);

        assert_eq!(reordered[0].trim_start_ms, 10);
        assert_eq!(reordered[1].gap_ms, 50);

        // 4. Remove Clip
        remove_clip(&pool, &story.id, &clip2.id).await?;
        let remaining = get_clips(&pool, &story.id).await?;
        assert_eq!(remaining.len(), 1);
        assert_eq!(remaining[0].id, clip1.id);

        Ok(())
    }
}
