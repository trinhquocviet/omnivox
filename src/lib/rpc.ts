import { invoke as tauriInvoke, InvokeArgs } from '@tauri-apps/api/core';
import { tauriCommands } from '@/config/tauri';
import type { PaginatedResponse } from '@/types/pagination';
import type { ModelConfig } from '@/types/models';
import type { Profile } from '@/types/audio-clone';
import type { AudioSynthesisResponse } from '@/types/synthesis';
import type { Story, StoryResource } from '@/types/stories';

export interface TauriCommandSchema {
  [tauriCommands.getModelsList]: {
    args: { cursor?: string | null; limit?: number };
    returns: PaginatedResponse<ModelConfig>;
  };
  [tauriCommands.getModels]: {
    args: Record<string, never>;
    returns: { data: ModelConfig[] };
  };
  [tauriCommands.addModel]: {
    args: { name: string; description?: string | undefined; hfLink: string };
    returns: string;
  };
  [tauriCommands.deleteModel]: {
    args: { id: string };
    returns: void;
  };

  [tauriCommands.getProfiles]: {
    args: { cursor?: string | null; limit?: number };
    returns: PaginatedResponse<Profile>;
  };
  [tauriCommands.getProfile]: {
    args: { id: string };
    returns: Profile;
  };
  [tauriCommands.createProfile]: {
    args: {
      title: string;
      description?: string | undefined;
      language: string;
      refText: string;
      instruct: string | null;
      defaultEngine: string;
      audioBytes: any;
      audioExtension: string;
    };
    returns: Profile;
  };
  [tauriCommands.updateProfile]: {
    args: {
      id: string;
      title: string;
      description?: string | undefined;
      language: string;
      refText: string;
      instruct: string | null;
      defaultEngine: string;
      audioBytes: any;
      audioExtension: string;
    };
    returns: Profile;
  };
  [tauriCommands.deleteProfile]: {
    args: { id: string };
    returns: void;
  };

  [tauriCommands.getGenerations]: {
    args: { cursor?: string | null; limit?: number };
    returns: PaginatedResponse<AudioSynthesisResponse>;
  };
  [tauriCommands.getAudioSyntheses]: {
    args: { cursor?: string | null; limit?: number };
    returns: PaginatedResponse<AudioSynthesisResponse>;
  };
  [tauriCommands.createAudioSynthesis]: {
    args: {
      payload: {
        text: string;
        language: string;
        modelId: string;
        profileId: string | null;
        instruct?: string | undefined;
        refAudio?: string | undefined;
        refText?: string | undefined;
        additionalSettings: any;
        storyId?: string | undefined;
        name?: string | undefined;
      }
    };
    returns: AudioSynthesisResponse;
  };
  [tauriCommands.regenerateAudioSynthesis]: {
    args: { id: string };
    returns: { message: string; data: AudioSynthesisResponse };
  };
  [tauriCommands.getAudioSynthesisById]: {
    args: { id: string };
    returns: { data: AudioSynthesisResponse };
  };
  [tauriCommands.deleteAudioSynthesis]: {
    args: { id: string };
    returns: void;
  };
  [tauriCommands.cancelAudioSynthesis]: {
    args: { id: string };
    returns: void;
  };
  [tauriCommands.downloadAudioSynthesis]: {
    args: { id: string; savePath: string };
    returns: void;
  };

  [tauriCommands.getStories]: {
    args: { cursor?: string | null; limit?: number };
    returns: PaginatedResponse<Story>;
  };
  [tauriCommands.getStory]: {
    args: { id: string };
    returns: Story;
  };
  [tauriCommands.createStory]: {
    args: { payload: { title: string; description: string | null } };
    returns: Story;
  };
  [tauriCommands.updateStory]: {
    args: { id: string; payload: { title: string; description?: string } };
    returns: Story;
  };
  [tauriCommands.deleteStory]: {
    args: { id: string };
    returns: void;
  };
  [tauriCommands.addStoryClip]: {
    args: { id: string; payload: { audioSynthesisId: string; position: number; gapMs?: number; trimStartMs?: number; trimEndMs?: number } };
    returns: any; // Ideally StoryClipResponse
  };
  [tauriCommands.removeStoryClip]: {
    args: { id: string; clipId: string };
    returns: void;
  };
  [tauriCommands.reorderStoryClips]: {
    args: { id: string; payload: { id: string; position: number; gapMs?: number; trimStartMs?: number; trimEndMs?: number }[] };
    returns: void;
  };
  [tauriCommands.buildStory]: {
    args: { id: string };
    returns: Story;
  };
  [tauriCommands.exportStory]: {
    args: { id: string; savePath: string };
    returns: void;
  };
  [tauriCommands.getStoryResources]: {
    args: { id: string };
    returns: { items: StoryResource[] };
  };
  [tauriCommands.addStoryResource]: {
    args: { id: string; payload: { audioSynthesisId: string; name: string } };
    returns: StoryResource;
  };
  [tauriCommands.removeStoryResource]: {
    args: { id: string; audioSynthesisId: string };
    returns: void;
  };

  [tauriCommands.getAppStatus]: {
    args: Record<string, never>;
    returns: any; // AppStatus
  };
  [tauriCommands.getSidecarStatus]: {
    args: Record<string, never>;
    returns: any[]; // SidecarStatus[]
  };
  [tauriCommands.loadOmnivoice]: {
    args: Record<string, never>;
    returns: void;
  };
  [tauriCommands.unloadOmnivoice]: {
    args: Record<string, never>;
    returns: void;
  };
  [tauriCommands.getInitialLogs]: {
    args: Record<string, never>;
    returns: string;
  };
  [tauriCommands.readAudioFile]: {
    args: { path: string };
    returns: number[];
  };
  [tauriCommands.getAudioDurationMs]: {
    args: { path: string };
    returns: number;
  };

  [tauriCommands.trackAction]: {
    args: { action: string };
    returns: void;
  };
}

export type ValidCommand = Extract<keyof TauriCommandSchema, string>;

export async function rpc<TCommand extends ValidCommand>(
  command: TCommand,
  ...args: TauriCommandSchema[TCommand]['args'] extends Record<string, never>
    ? []
    : [TauriCommandSchema[TCommand]['args']]
): Promise<TauriCommandSchema[TCommand]['returns']> {
  return tauriInvoke<TauriCommandSchema[TCommand]['returns']>(
    command,
    args[0] as InvokeArgs | undefined
  );
}
