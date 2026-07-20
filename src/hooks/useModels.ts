import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tauriCommands } from '@/config/tauri';
import { ModelConfig } from '@/types/models';
import { PaginatedResponse } from '@/types/pagination';
import toast from 'react-hot-toast/headless';
import { api } from '@/config/api';
import { rpc } from '@/lib/rpc';
import { queryKeys } from '@/lib/queryKeys';

async function fetchJson<T>(url: string, options?: RequestInit, errorMsg = 'Request failed'): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(errorMsg);
  const data = await res.json();
  return data;
}

export function useModels() {
  const query = useInfiniteQuery({
    queryKey: queryKeys.models.all(),
    queryFn: async ({ pageParam = null }: { pageParam?: string | null }) => {
      const res = await rpc(tauriCommands.getModelsList, {
        cursor: pageParam,
        limit: 12
      });
      return res;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage?.nextCursor ?? null,
    staleTime: 5000,
  });

  const models = query.data?.pages.flatMap((page) => page.items) ?? [];

  return {
    ...query,
    models,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) {
        query.fetchNextPage();
      }
    }
  };
}

function useModelMutation<TData = unknown, TVariables = void>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: {
    successMessage?: string;
    errorMessage?: string;
    onSuccess?: (data: TData, variables: TVariables) => void;
  }
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.models.all() });
      if (options?.successMessage) toast.success(options.successMessage);
      options?.onSuccess?.(data, variables);
    },
    onError: (e) => {
      if (options?.errorMessage) {
        const detail = e instanceof Error ? e.message : (typeof e === 'string' ? e : '');
        toast.error(detail ? `${options.errorMessage}: ${detail}` : options.errorMessage);
      }
    }
  });
}

export function useAddDbModel() {
  return useModelMutation(
    (data: { name: string; description?: string; hfLink: string }) =>
      rpc(tauriCommands.addModel, {
        name: data.name,
        description: data.description,
        hfLink: data.hfLink,
      }),
    {
      successMessage: 'Model added successfully',
      errorMessage: 'Failed to add model',
    }
  );
}

export function useDeleteDbModel() {
  return useModelMutation(
    (id: string) => rpc(tauriCommands.deleteModel, { id }),
    {
      successMessage: 'Model removed',
      errorMessage: 'Failed to remove model',
    }
  );
}

export function useDownloadModel() {
  return useModelMutation(
    (modelId: string) => fetchJson(api.modelDownload(modelId), { method: 'POST' }, 'Failed to download model'),
    { errorMessage: 'Failed to start download' }
  );
}

export function useCancelDownload() {
  return useModelMutation(
    (modelId: string) => fetchJson(api.modelDownload(modelId), { method: 'DELETE' }, 'Failed to cancel download'),
    {
      successMessage: 'Download cancelled',
      errorMessage: 'Failed to cancel download',
    }
  );
}

export function useDeleteModel() {
  return useModelMutation(
    (modelId: string) => fetchJson(api.modelById(modelId), { method: 'DELETE' }, 'Failed to delete model'),
    { errorMessage: 'Failed to remove model' }
  );
}

export function useCheckUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (modelId: string) =>
      fetchJson<{ has_update: boolean }>(api.modelCheckUpdate(modelId), undefined, 'Failed to check for updates'),
    onSuccess: (data, modelId) => {
      if (data.has_update) {
        queryClient.setQueryData<import('@tanstack/react-query').InfiniteData<PaginatedResponse<ModelConfig>>>(
          queryKeys.models.all(),
          (old) => {
            if (!old) return old;
            return {
              ...old,
              pages: old.pages.map((page) => ({
                ...page,
                items: page.items.map((m) =>
                  m.id === modelId ? { ...m, hasUpdate: true } : m
                ),
              })),
            };
          }
        );
        toast.success('Update available');
      } else {
        toast.success('Model is up to date');
      }
    },
    onError: () => {
      toast.error('Failed to check for updates');
    },
  });
}

