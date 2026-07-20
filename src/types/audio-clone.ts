import { ModelConfig } from './models';

export interface Profile {
  id: string;
  title: string;
  language: string; // e.g. "Auto", "English"
  languageShortCode?: string; // e.g. "EN"
  modelId: string; // e.g. "OmniVoice"
  refText: string;
  refAudioPath: string; // Used for playback and cloning
  instruct?: string;
  model?: ModelConfig;
}

export interface GenerationSettings {
  language: string;
  instruct: string;
  refText: string;
  refAudioPath: string;
  modelId: string;
  inferenceSteps: number;
  guidanceScale: number;
  speed: number;
  duration?: number | null;
  denoise: boolean;
  preprocessPrompt: boolean;
  postprocessOutput: boolean;
}

