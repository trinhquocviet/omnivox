import { AudioSynthesisResponse } from './synthesis';

export interface Story { 
  id: string;
  title: string;
  description: string | null;
  builtAudioPath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoryResource {
  id: string;
  storyId: string;
  audioSynthesisId: string;
  name: string;
  createdAt: string;
  synthesis?: AudioSynthesisResponse;
}

export interface StoryClipResponse {
  id: string;
  storyId: string;
  audioSynthesisId: string;
  position: number;
  gapMs: number;
  trimStartMs: number;
  trimEndMs: number;
}

export interface StoryDetailResponse extends Story {
  clips: StoryClipResponse[];
}
