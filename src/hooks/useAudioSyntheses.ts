import { useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tauriCommands, tauriEvents } from '@/config/tauri';
import { useTauriEvent } from './useTauriEvent';
import { rpc } from '@/lib/rpc';
import { queryKeys } from '@/lib/queryKeys';

const ITEMS_PER_PAGE = 12;

export function useAudioSyntheses() {
  const queryClient = useQueryClient();

  const invalidateSynthesesQuery = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.audioSyntheses.all() });
  };

  const synthesesQuery = useInfiniteQuery({
    queryKey: queryKeys.audioSyntheses.all(),
    queryFn: async ({ pageParam = null }: { pageParam?: string | null }) => {
      return rpc(tauriCommands.getAudioSyntheses, {
        cursor: pageParam,
        limit: ITEMS_PER_PAGE
      });
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const loadMore = () => {
    if (synthesesQuery.hasNextPage && !synthesesQuery.isFetchingNextPage) {
      synthesesQuery.fetchNextPage();
    }
  };

  const data = useMemo(() => {
    return synthesesQuery.data?.pages.flatMap(page => page.items) ?? [];
  }, [synthesesQuery.data]);

  useTauriEvent(tauriEvents.generationComplete, invalidateSynthesesQuery);
  useTauriEvent(tauriEvents.generationError, invalidateSynthesesQuery);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => rpc(tauriCommands.deleteAudioSynthesis, { id }),
    onSuccess: invalidateSynthesesQuery,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => rpc(tauriCommands.cancelAudioSynthesis, { id }),
    onSuccess: invalidateSynthesesQuery,
  });

  return {
    synthesesQuery,
    data,
    loadMore,
    deleteAudioSynthesis: deleteMutation.mutateAsync,
    cancelAudioSynthesis: cancelMutation.mutateAsync,
    invalidateSynthesesQuery,
  };
}
