import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tauriCommands, tauriEvents } from '@/config/tauri';
import { useTauriEvent } from './useTauriEvent';
import { rpc } from '@/lib/rpc';
import { queryKeys } from '@/lib/queryKeys';

export function useGenerations() {
  const queryClient = useQueryClient();

  const generationsQuery = useInfiniteQuery({
    queryKey: queryKeys.generations.all(),
    queryFn: async ({ pageParam = null }: { pageParam?: string | null }) => {
      const data = await rpc(tauriCommands.getGenerations, {
        cursor: pageParam,
        limit: 12
      });
      return data;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const loadMore = () => {
    if (generationsQuery.hasNextPage && !generationsQuery.isFetchingNextPage) {
      generationsQuery.fetchNextPage();
    }
  };

  const data = generationsQuery.data?.pages.flatMap(page => page.items) ?? [];

  useTauriEvent(tauriEvents.generationComplete, () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.generations.all() });
  });

  useTauriEvent(tauriEvents.generationError, () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.generations.all() });
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await rpc(tauriCommands.deleteAudioSynthesis, { id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.generations.all() });
      queryClient.invalidateQueries({ queryKey: queryKeys.audioSyntheses.all() });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await rpc(tauriCommands.cancelAudioSynthesis, { id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.generations.all() });
    },
  });

  return {
    generationsQuery,
    data,
    loadMore,
    deleteGeneration: deleteMutation.mutateAsync,
    cancelGeneration: cancelMutation.mutateAsync,
  };
}
