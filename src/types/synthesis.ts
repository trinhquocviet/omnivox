export const GenerationStatus = {
  Pending: 'pending',
  Running: 'running',
  Completed: 'completed',
  Failed: 'failed',
  Cancelled: 'cancelled'
} as const;

export type GenerationStatus = typeof GenerationStatus[keyof typeof GenerationStatus];

export const isProcessingStatus = (status: GenerationStatus): boolean => {
  return status === GenerationStatus.Pending || status === GenerationStatus.Running;
};

export interface Generation {
  id: string;
  profileSnapshot: string;
  modelSnapshot: string;
  additionalSettings: string;
  status: GenerationStatus;
  errorMessage: string;
  durationMs: number | null;
  createdAt: string;
  completedAt: string | null;
}

export interface AudioSynthesis {
  id: string;
  generationId: string;
  outputPath: string;
  createdAt: string;
  updatedAt: string;
  name: string | null;
  text: string;
  language: string;
  status: GenerationStatus;
  profileId: string | null;
}

export interface AudioSynthesisResponse extends AudioSynthesis {
  generation: Generation;
  storyId?: string;
}
