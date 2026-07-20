use serde::Serialize;

#[derive(Clone, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum TaskStatus {
    Pending,
    Progress,
    Success,
    Error,
}

#[derive(Clone, Serialize)]
pub struct TaskEventPayload<T> {
    pub task_id: String,
    pub status: TaskStatus,
    pub progress: u8, // 0-100
    pub message: Option<String>,
    pub data: Option<T>,
    pub error: Option<String>,
}
