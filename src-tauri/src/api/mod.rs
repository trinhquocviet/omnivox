use poem::{get, Route};

pub fn setup_router() -> Route {
    Route::new().at("/health", get(health_check))
}

#[poem::handler]
async fn health_check() -> &'static str {
    "OK"
}
