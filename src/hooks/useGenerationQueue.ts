import { create } from 'zustand';
import { GenerationSettings } from '@/types/audio-clone';
import { AudioSynthesisResponse, GenerationStatus } from '@/types/synthesis';
import { tauriCommands, tauriEvents } from '@/config/tauri';
import { useTauriEvent } from './useTauriEvent';
import { rpc } from '@/lib/rpc';

export interface QueueTask extends AudioSynthesisResponse {
  progress: number;
  modelId?: string;
  additionalSettings?: string | null;
  errorMessage?: string | null;
}

export interface EnqueueTaskParams {
  text: string;
  settings: GenerationSettings;
  profileId: string | null;
  storyId?: string | undefined;
  name?: string | undefined;
}

export const extractSettingsFromTask = (task: Partial<QueueTask> & AudioSynthesisResponse): GenerationSettings => {
  const settingsStr = task.additionalSettings || task.generation?.additionalSettings;
  const customSettings = parseCustomSettings(settingsStr);

  return {
    language: task.language || customSettings.language || 'en',
    modelId: task.modelId || customSettings.modelId || customSettings.engine || 'omnivoice',
    instruct: '',
    refText: '',
    refAudioPath: '',
    inferenceSteps: customSettings.inferenceSteps ?? 32,
    guidanceScale: customSettings.guidanceScale ?? 2.0,
    speed: customSettings.speed ?? 1.0,
    denoise: customSettings.denoise ?? true,
    preprocessPrompt: customSettings.preprocessPrompt ?? true,
    postprocessOutput: customSettings.postprocessOutput ?? true,
  };
};

const parseCustomSettings = (settingsStr?: string | null) => {
  if (!settingsStr) return {};
  try {
    return JSON.parse(settingsStr);
  } catch (error) {
    console.warn('Failed to parse additional settings:', error);
    return {};
  }
};

const mapToQueueTask = (task: AudioSynthesisResponse): QueueTask => {
  const customSettings = parseCustomSettings(task.generation?.additionalSettings);
  return {
    ...task,
    modelId: customSettings.modelId || customSettings.engine || 'omnivoice',
    progress: task.status === 'completed' ? 100 : 0
  };
};

interface GenerationStore {
  tasks: QueueTask[];
  isProcessing: boolean;
  hasMore: boolean;
  isFetchingNextPage: boolean;
  nextCursor: string | null;
  enqueueTask: (params: EnqueueTaskParams) => Promise<void>;
  retryTask: (task: QueueTask) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  cancelTask: (id: string) => Promise<void>;
  updateTaskProgress: (id: string, progress: number, status: string) => void;
  updateTaskComplete: (id: string) => void;
  updateTaskError: (id: string, error: string) => void;
  fetchTasks: () => Promise<void>;
  loadMoreTasks: () => Promise<void>;
}

export const useGenerationQueue = create<GenerationStore>((set, get) => {
  const updateTaskState = (id: string, updates: Partial<QueueTask>) => {
    set((state) => ({
      tasks: state.tasks.map(t =>
        (t.id === id || t.generationId === id) ? { ...t, ...updates } : t
      )
    }));
  };

  return {
    tasks: [],
    isProcessing: false,
    hasMore: true,
    isFetchingNextPage: false,
    nextCursor: null,

    updateTaskProgress: (id: string, progress: number, status: string) => {
      updateTaskState(id, { progress, status: status as GenerationStatus });
    },

    updateTaskComplete: (id: string) => {
      updateTaskState(id, { status: 'completed', progress: 100 });
      get().fetchTasks();
    },

    updateTaskError: (id: string, error: string) => {
      updateTaskState(id, { status: 'failed', errorMessage: error });
    },

    fetchTasks: async () => {
      try {
        const res = await rpc(tauriCommands.getAudioSyntheses, { limit: 12 });
        const queueTasks = res.items.map(mapToQueueTask);
        set({ tasks: queueTasks, hasMore: res.hasMore, nextCursor: res.nextCursor });
      } catch (err) {
        console.error('Failed to fetch generation tasks:', err);
      }
    },

    loadMoreTasks: async () => {
      const { hasMore, nextCursor, isFetchingNextPage, tasks } = get();
      if (!hasMore || isFetchingNextPage) return;

      set({ isFetchingNextPage: true });
      try {
        const res = await rpc(tauriCommands.getAudioSyntheses, {
          cursor: nextCursor,
          limit: 12
        });
        const newTasks = res.items.map(mapToQueueTask);
        set({
          tasks: [...tasks, ...newTasks],
          hasMore: res.hasMore,
          nextCursor: res.nextCursor,
          isFetchingNextPage: false
        });
      } catch (err) {
        console.error('Failed to load more tasks:', err);
        set({ isFetchingNextPage: false });
      }
    },

    enqueueTask: async ({ text, settings, profileId, storyId, name }: EnqueueTaskParams) => {
      set({ isProcessing: true });
      try {
        await rpc(tauriCommands.createAudioSynthesis, {
          payload: {
            text,
            language: settings.language,
            modelId: settings.modelId,
            profileId: profileId,
            instruct: settings.instruct || undefined,
            refAudio: settings.refAudioPath ? decodeURIComponent(settings.refAudioPath.replace(/^https?:\/\/asset\.localhost\//, '').replace(/^asset:\/\/localhost\//, '')) : undefined,
            refText: settings.refText || undefined,
            additionalSettings: {
              inferenceSteps: settings.inferenceSteps,
              guidanceScale: settings.guidanceScale,
              speed: settings.speed,
              duration: settings.duration || null,
              denoise: settings.denoise,
              preprocessPrompt: settings.preprocessPrompt,
              postprocessOutput: settings.postprocessOutput
            },
            storyId: storyId,
            name: name
          }
        });
        await get().fetchTasks();
      } catch (err) {
        console.error('Failed to enqueue task:', err);
      } finally {
        set({ isProcessing: false });
      }
    },

    retryTask: async (task: QueueTask) => {
      await get().removeTask(task.id);
      const settings = extractSettingsFromTask(task);

      await get().enqueueTask({
        text: task.text,
        settings,
        profileId: task.profileId,
        storyId: task.storyId || undefined,
        name: task.name || undefined
      });
    },

    removeTask: async (id: string) => {
      try {
        await rpc(tauriCommands.deleteAudioSynthesis, { id });
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id && t.generationId !== id)
        }));
      } catch (err) {
        console.error('Failed to delete task:', err);
      }
    },

    cancelTask: async (id: string) => {
      try {
        await rpc(tauriCommands.cancelAudioSynthesis, { id });
        await get().fetchTasks();
      } catch (err) {
        console.error('Failed to cancel task:', err);
      }
    },
  };
});

export function useGenerationQueueEvents() {
  const updateTaskProgress = useGenerationQueue(state => state.updateTaskProgress);
  const updateTaskComplete = useGenerationQueue(state => state.updateTaskComplete);
  const updateTaskError = useGenerationQueue(state => state.updateTaskError);

  useTauriEvent<{ task_id: string; progress: number; status: string }>(
    tauriEvents.generationProgress,
    (payload) => updateTaskProgress(payload.task_id, payload.progress, payload.status)
  );

  useTauriEvent<{ task_id: string }>(
    tauriEvents.generationComplete,
    (payload) => updateTaskComplete(payload.task_id)
  );

  useTauriEvent<{ task_id: string; error?: string }>(
    tauriEvents.generationError,
    (payload) => updateTaskError(payload.task_id, payload.error || 'Unknown error')
  );
}
