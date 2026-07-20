export const ModelStatus = {
  NOT_DOWNLOADED: 'not_downloaded',
  DOWNLOADING: 'downloading',
  DOWNLOADED: 'downloaded',
  ERROR: 'error',
  UPDATE_AVAILABLE: 'update_available',
} as const;

export type ModelStatus = typeof ModelStatus[keyof typeof ModelStatus];

export interface ModelFeature {
  id: string;
  label: string;
}

export interface ModelConfig {
  id: string;
  name: string;
  repoId?: string;
  engineType?: string;
  size: string;
  projectUrl: string;
  features: ModelFeature[];
  status: ModelStatus;
  downloadProgress?: number;
  downloadPath?: string;
  hasUpdate?: boolean;
  introduction: string;
  isCustom?: boolean;
}

export const isModelReady = (model: ModelConfig): boolean => {
  return model.status === ModelStatus.DOWNLOADED || model.status === ModelStatus.UPDATE_AVAILABLE || !!model.isCustom;
};
