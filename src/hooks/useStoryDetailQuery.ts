import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tauriCommands } from '@/config/tauri';
import { StoryClipResponse, StoryDetailResponse } from '@/types/stories';
import { save } from '@tauri-apps/plugin-dialog';
import { rpc } from '@/lib/rpc';
import { queryKeys } from '@/lib/queryKeys';

export function useStoryDetailQuery(storyId: string) {
  const queryClient = useQueryClient();

  const storyQuery = useQuery({
    queryKey: queryKeys.stories.byId(storyId),
    queryFn: async (): Promise<StoryDetailResponse> => {
      // The return type is technically Story, but asserted as StoryDetailResponse here.
      return await rpc(tauriCommands.getStory, { id: storyId }) as StoryDetailResponse;
    },
    enabled: !!storyId,
  });

  const updateStoryMutation = useMutation({
    mutationFn: async (data: { title: string; description?: string }) => {
      return await rpc(tauriCommands.updateStory, {
        id: storyId,
        payload: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.byId(storyId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.all() });
    },
  });

  const addClipMutation = useMutation({
    mutationFn: async (data: { audioSynthesisId: string; position: number; gapMs?: number; trimStartMs?: number; trimEndMs?: number }) => {
      return await rpc(tauriCommands.addStoryClip, {
        id: storyId,
        payload: data,
      }) as StoryClipResponse;
    },
  });

  const removeClipMutation = useMutation({
    mutationFn: async (clipId: string) => {
      await rpc(tauriCommands.removeStoryClip, { id: storyId, clipId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.byId(storyId) });
    },
  });

  const reorderClipsMutation = useMutation({
    mutationFn: async (clips: { id: string; position: number; gapMs?: number; trimStartMs?: number; trimEndMs?: number }[]) => {
      await rpc(tauriCommands.reorderStoryClips, {
        id: storyId,
        payload: clips,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.byId(storyId) });
    },
  });

  const buildStoryMutation = useMutation({
    mutationFn: async () => {
      await rpc(tauriCommands.buildStory, { id: storyId });
    },
    onSuccess: () => {
      // Re-fetch story to get updated builtAudioPath
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.byId(storyId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.all() });
    },
  });

  // Helper function to handle the export flow
  const exportStory = async () => {
    try {
      // Prompt user for save location
      const savePath = await save({
        filters: [{ name: 'Audio', extensions: ['wav'] }],
        defaultPath: `story_${storyId}.wav`,
      });

      if (!savePath) return; // User cancelled

      await rpc(tauriCommands.exportStory, {
        id: storyId,
        savePath,
      });
    } catch (e) {
      console.error('Failed to export story:', e);
      throw e;
    }
  };

  return {
    storyQuery,
    updateStoryMutation,
    addClipMutation,
    removeClipMutation,
    reorderClipsMutation,
    buildStoryMutation,
    exportStory,
  };
}
