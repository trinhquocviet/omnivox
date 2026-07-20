import React from 'react';
import { GenerationStatus } from '@/types/synthesis';

/** Common audio item shape used across card and clip variants */
export interface AudioItemBase {
  id: string;
  text: string;
  name?: string | null;
  status: GenerationStatus;
  audioPath?: string | null;
  modelId?: string | null;
  modelName?: string | null;
  profileTitle?: string | null;
  storyId?: string | null;
}

export type BaseAudioCardProps = {
  className?: string;
  style?: React.CSSProperties;
};

export type ClipVariantProps = BaseAudioCardProps & {
  variant: 'clip';
  item: AudioItemBase; // Specify actual clip type later if needed
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
};

export type SynthesisVariantProps = BaseAudioCardProps & {
  variant: 'synthesis';
  id: string;
  // Use a flat structure for presentation, but include necessary ids for actions
  status: GenerationStatus;
  text: string;
  language?: string;
  modelId?: string;
  profileTitle?: string;
  profileId?: string | null;
  storyName?: string;
  storyId?: string | null;
  name?: string | null;
  audioPath?: string | null;
  errorMessage?: string;
  generationId: string;
  additionalSettings?: any;
};

export type AudioCardProps = ClipVariantProps | SynthesisVariantProps;
