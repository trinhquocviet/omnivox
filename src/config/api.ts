export const API_BASE_URL = `http://127.0.0.1:${import.meta.env.VITE_BACKEND_PORT}`;

export const api = {
  getProfileAudio: (profileId: string) => `${API_BASE_URL}/api/v1/audio/profile/${profileId}`,
  
  // Models
  models: () => `${API_BASE_URL}/api/v1/models`,
  modelEvents: () => `${API_BASE_URL}/api/v1/models/events`,
  modelById: (modelId: string) => `${API_BASE_URL}/api/v1/models/${modelId}`,
  modelDownload: (modelId: string) => `${API_BASE_URL}/api/v1/models/${modelId}/download`,
  modelCheckUpdate: (modelId: string) => `${API_BASE_URL}/api/v1/models/${modelId}/check_update`,
};
