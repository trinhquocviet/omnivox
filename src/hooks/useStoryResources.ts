import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tauriCommands, tauriEvents } from '@/config/tauri';
import { StoryResource } from '@/types/stories';
import { useTauriEvent } from './useTauriEvent';
import { rpc } from '@/lib/rpc';
import { queryKeys } from '@/lib/queryKeys';

export function useStoryResources(storyId: string) {
  const queryClient = useQueryClient();

  useTauriEvent(tauriEvents.generationComplete, () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.stories.resources(storyId) });
  });

  const resourcesQuery = useQuery({
    queryKey: queryKeys.stories.resources(storyId),
    queryFn: async (): Promise<StoryResource[]> => {
      const res = await rpc(tauriCommands.getStoryResources, { id: storyId });
      return res.items || [];
    },
    enabled: !!storyId,
  });

  const addResourceMutation = useMutation({
    mutationFn: async (data: { audioSynthesisId: string; name: string }) => {
      return await rpc(tauriCommands.addStoryResource, {
        id: storyId,
        payload: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.resources(storyId) });
    },
  });

  const removeResourceMutation = useMutation({
    mutationFn: async (audioSynthesisId: string) => {
      await rpc(tauriCommands.removeStoryResource, {
        id: storyId,
        audioSynthesisId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.resources(storyId) });
      // We should also invalidate generation history if it was deleted
      // The backend handles exclusive generation deletion, so we might want to refresh history globally if needed
    },
  });

  return {
    resourcesQuery,
    addResourceMutation,
    removeResourceMutation,
  };
}
