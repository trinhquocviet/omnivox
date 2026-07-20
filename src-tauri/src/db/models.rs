use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct AudioProfile {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub language: String,
    pub ref_audio_path: String,
    pub ref_text: Option<String>,
    pub instruct: Option<String>,
    #[serde(rename = "modelId")]
    pub default_engine: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioProfileResponse {
    #[serde(flatten)]
    pub profile: AudioProfile,
    pub model: Option<crate::api::models::ModelConfig>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewAudioProfile {
    pub title: String,
    pub description: Option<String>,
    pub language: String,
    pub ref_audio_path: String,
    pub ref_text: Option<String>,
    pub instruct: Option<String>,
    pub default_engine: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Generation {
    pub id: String,
    pub profile_snapshot: String,
    pub model_snapshot: String,
    pub additional_settings: Option<String>,
    pub status: String,
    pub error_message: Option<String>,
    pub duration_ms: Option<i64>,
    pub created_at: String,
    pub completed_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct AudioSynthesis {
    pub id: String,
    pub generation_id: String,
    pub output_path: String,
    pub created_at: String,
    pub updated_at: String,
    pub name: Option<String>,
    pub text: String,
    pub language: String,
    pub status: String,
    pub profile_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioSynthesisResponse {
    #[serde(flatten)]
    pub audio_synthesis: AudioSynthesis,
    pub generation: Generation,
    pub story_id: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewGenerationJob {
    pub profile_id: Option<String>,
    pub text: String,
    pub language: String,
    pub model_id: Option<String>,
    // The following fields can override profile settings if provided
    pub instruct: Option<String>,
    pub ref_audio: Option<String>,
    pub ref_text: Option<String>,
    pub additional_settings: Option<AdditionalSettings>,
    pub story_id: Option<String>,
    pub name: Option<String>,
}

fn default_inference_steps() -> u32 {
    32
}
fn default_guidance_scale() -> f32 {
    2.0
}
fn default_speed() -> f32 {
    1.0
}
fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdditionalSettings {
    #[serde(default = "default_inference_steps")]
    pub inference_steps: u32,
    #[serde(default = "default_guidance_scale")]
    pub guidance_scale: f32,
    #[serde(default = "default_speed")]
    pub speed: f32,
    pub duration: Option<u32>,
    #[serde(default = "default_true")]
    pub denoise: bool,
    #[serde(default = "default_true")]
    pub preprocess_prompt: bool,
    #[serde(default = "default_true")]
    pub postprocess_output: bool,
}

impl Default for AdditionalSettings {
    fn default() -> Self {
        Self {
            inference_steps: 32,
            guidance_scale: 2.0,
            speed: 1.0,
            duration: None,
            denoise: true,
            preprocess_prompt: true,
            postprocess_output: true,
        }
    }
}

impl NewGenerationJob {
    pub fn validate(&self) -> Result<(), String> {
        if self.text.trim().is_empty() {
            return Err("Text cannot be empty.".to_string());
        }
        if let Some(settings) = &self.additional_settings {
            if settings.speed <= 0.0 || settings.speed > 5.0 {
                return Err("Speed must be between 0.1 and 5.0.".to_string());
            }
            if settings.inference_steps < 1 || settings.inference_steps > 150 {
                return Err("Inference steps must be between 1 and 150.".to_string());
            }
            if settings.guidance_scale <= 0.0 || settings.guidance_scale > 20.0 {
                return Err("Guidance scale must be between 0.1 and 20.0.".to_string());
            }
        }
        Ok(())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Story {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub built_audio_path: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewStory {
    pub title: String,
    pub description: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct StoryClip {
    pub id: String,
    pub story_id: String,
    pub audio_synthesis_id: String,
    pub position: i64,
    pub gap_ms: i64,
    pub trim_start_ms: i64,
    pub trim_end_ms: i64,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewStoryClip {
    pub audio_synthesis_id: String,
    pub position: i64,
    #[serde(default)]
    pub gap_ms: i64,
    #[serde(default)]
    pub trim_start_ms: i64,
    #[serde(default)]
    pub trim_end_ms: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct StoryResource {
    pub id: String,
    pub story_id: String,
    pub audio_synthesis_id: String,
    pub name: String,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoryResourceResponse {
    #[serde(flatten)]
    pub resource: StoryResource,
    pub synthesis: Option<AudioSynthesisResponse>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewStoryResource {
    pub audio_synthesis_id: String,
    pub name: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PaginatedResponse<T> {
    pub items: Vec<T>,
    pub next_cursor: Option<String>,
    pub has_more: bool,
}

