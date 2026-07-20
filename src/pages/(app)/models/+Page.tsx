import { useEffect, useState, useMemo } from 'react';
import { ModelList } from './_components/ModelList';
import { ModelConfig, ModelStatus } from '@/types/models';
import toast from 'react-hot-toast/headless';
import { useModels } from '@/hooks/useModels';
import { useQueryClient } from '@tanstack/react-query';
import { listen } from '@tauri-apps/api/event';
import { tauriEvents } from '@/config/tauri';
import { AddModelModal } from './_components/AddModelModal';
import { LoadMoreButton } from '@/components/common/LoadMoreButton';

function mergeModelStates(
  backendModels: ModelConfig[] | undefined,
  sseState: Record<string, Partial<ModelConfig>>
): ModelConfig[] {
  if (!backendModels) return [];
  return backendModels.map(model => {
    const sseModel = sseState[model.id] || {};

    return {
      ...model,
      status: sseModel.status || model.status || 'not_downloaded',
      downloadProgress: sseModel.downloadProgress ?? model.downloadProgress,
      downloadPath: sseModel.downloadPath || model.downloadPath
    } as ModelConfig;
  });
}

function sortModelsByStatus(models: ModelConfig[]): ModelConfig[] {
  return [...models].sort((a, b) => {
    const isADownloaded = a.status === ModelStatus.DOWNLOADED || a.status === ModelStatus.DOWNLOADING;
    const isBDownloaded = b.status === ModelStatus.DOWNLOADED || b.status === ModelStatus.DOWNLOADING;
    if (isADownloaded && !isBDownloaded) return -1;
    if (!isADownloaded && isBDownloaded) return 1;
    return 0;
  });
}

export default function ModelsPage() {
  const { models: backendModels, isLoading, hasNextPage, isFetchingNextPage, loadMore } = useModels();
  const queryClient = useQueryClient();

  const [sseState, setSseState] = useState<Record<string, Partial<ModelConfig>>>({});

  const models = useMemo(
    () => mergeModelStates(backendModels, sseState),
    [backendModels, sseState]
  );


  useEffect(() => {
    let unlisten: (() => void) | undefined;

    async function setupListener() {
      unlisten = await listen(tauriEvents.modelProgress, (event: any) => {
        try {
          const payload = event.payload;
          const isCompleted = payload.status === ModelStatus.DOWNLOADED;

          if (isCompleted) {
            toast.success(`Download complete!`);
            queryClient.invalidateQueries({ queryKey: ['models'] });
          }

          setSseState(prev => ({
            ...prev,
            [payload.id]: {
              status: payload.status,
              downloadProgress: payload.progress * 100,
              downloadPath: payload.localPath
            }
          }));
        } catch (err) {
          console.error('Failed to parse model progress', err);
        }
      });
    }

    setupListener();

    return () => {
      if (unlisten) unlisten();
    };
  }, [queryClient]);

  const sortedModels = sortModelsByStatus(models);
  const showLoading = isLoading && models.length === 0;

  return (
    <div className="max-w-6xl mx-auto relative flex flex-col h-full">

      <div className="flex-1 w-full overflow-y-auto">
        <ModelList models={sortedModels} isLoading={showLoading} />
        
        {models.length > 0 && (
          <LoadMoreButton 
            hasMore={!!hasNextPage} 
            isLoading={isFetchingNextPage} 
            onClick={loadMore} 
          />
        )}
      </div>

      <AddModelModal />
    </div>
  );
}

