export type TaskStatus = 'pending' | 'progress' | 'success' | 'error';

export interface TaskEventPayload<T = unknown> {
    task_id: string;
    status: TaskStatus;
    progress: number;
    message?: string;
    data?: T;
    error?: string;
}
