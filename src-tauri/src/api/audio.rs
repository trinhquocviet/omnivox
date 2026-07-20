use crate::api::AppState;
use crate::db::repos::{profile_repo, synthesis_repo};
use poem::{
    get, handler,
    web::{Data, Path},
    Body, Response, Route,
};
use std::path::PathBuf;

#[handler]
async fn get_audio(
    state: Data<&AppState>,
    Path((kind, id)): Path<(String, String)>,
) -> poem::Result<Response> {
    let pool = &state.pool;

    let file_path = match kind.as_str() {
        "profile" => match profile_repo::get(pool, &id).await {
            Ok(Some(p)) => Some(p.ref_audio_path),
            Ok(None) => None,
            Err(e) => {
                log::error!("Failed to get profile from DB for id {}: {}", id, e);
                None
            }
        },
        "generation" => match synthesis_repo::get_audio_synthesis(pool, &id).await {
            Ok(g) => Some(g.audio_synthesis.output_path),
            Err(e) => {
                log::error!("Failed to get audio synthesis from DB for id {}: {}", id, e);
                None
            }
        },
        _ => None,
    };

    let path_str = match file_path {
        Some(path) => path,
        None => return Err(poem::error::NotFoundError.into()),
    };

    let path = PathBuf::from(&path_str);
    if !path.exists() {
        log::error!("Audio file not found on disk: {}", path_str);
        return Err(poem::error::NotFoundError.into());
    }

    match tokio::fs::read(&path).await {
        Ok(data) => Ok(Response::builder()
            .header("Content-Type", "audio/wav")
            .body(Body::from_vec(data))),
        Err(e) => {
            log::error!("Failed to read audio file at {}: {}", path_str, e);
            Err(poem::Error::from_string(
                "Failed to read audio file",
                poem::http::StatusCode::INTERNAL_SERVER_ERROR,
            ))
        }
    }
}

pub fn router() -> impl poem::Endpoint {
    Route::new().at("/:kind/:id", get(get_audio))
}
