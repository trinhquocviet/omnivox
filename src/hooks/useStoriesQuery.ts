import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Story } from '@/types/stories';
import { tauriCommands } from '@/config/tauri';
import { rpc } from '@/lib/rpc';
import { queryKeys } from '@/lib/queryKeys';

export function useStoriesQuery() {
  const query = useInfiniteQuery({
    queryKey: queryKeys.stories.all(),
    queryFn: async ({ pageParam = null }: { pageParam?: string | null }) => {
      return await rpc(tauriCommands.getStories, {
        cursor: pageParam,
        limit: 12
      });
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const stories = query.data?.pages.flatMap((page) => page.items) ?? [];

  return {
    ...query,
    stories,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) {
        query.fetchNextPage();
      }
    }
  };
}

export function useCreateStoryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { title: string; description: string }): Promise<Story> => {
      return await rpc(tauriCommands.createStory, {
        payload: {
          title: data.title,
          description: data.description || null,
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.all() });
    },
  });
}
