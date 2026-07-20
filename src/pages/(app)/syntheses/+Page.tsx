import { useMemo, useCallback } from 'react';
import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { useStoriesQuery } from '@/hooks/useStoriesQuery';
import { Loader2 } from 'lucide-react';
import { SynthesesEmptyState } from './_components/SynthesesEmptyState';
import { AudioSynthesisList } from './_components/AudioSynthesisList';
import { GenerationStatus } from '@/types/synthesis';
import { LoadMoreButton } from '@/components/common/LoadMoreButton';
import { extractProfileTitle, extractModelId, extractAdditionalSettings, findStoryTitle } from '@/utils/synthesisHelper';

export default function SynthesesPage() {
  const { synthesesQuery, data: audioHistory, loadMore: loadMoreAudios, deleteAudioSynthesis } = useAudioSyntheses();
  const { stories } = useStoriesQuery();

  const viewModels = useMemo(() => {
    return audioHistory
      .map(item => ({
        id: item.id,
        generationId: item.generationId,
        status: item.status as GenerationStatus,
        progress: undefined,
        errorMessage: item.generation?.errorMessage || null,
        text: item.text,
        language: item.language,
        modelId: extractModelId(item.generation),
        profileTitle: extractProfileTitle(item.generation),
        profileId: item.profileId,
        storyName: findStoryTitle(item.storyId, stories),
        outputPath: item.outputPath,
        additionalSettings: extractAdditionalSettings(item.generation),
      }));
  }, [audioHistory, stories]);

  const handleDelete = useCallback((id: string) => {
    deleteAudioSynthesis(id);
  }, [deleteAudioSynthesis]);

  const showLoading = synthesesQuery.isLoading && audioHistory.length === 0;

  const currentHistoryLength = viewModels.length;


  return (
    <div className="flex-1 max-w-7xl mx-auto w-full space-y-6">
      {showLoading && (
        <div className="flex justify-center p-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}

      {!showLoading && currentHistoryLength === 0 && (
        <SynthesesEmptyState />
      )}

      {currentHistoryLength > 0 && (
        <div className="space-y-3 pb-8">
          <AudioSynthesisList
            items={viewModels}
          />

          <LoadMoreButton
            hasMore={!!synthesesQuery.hasNextPage}
            isLoading={synthesesQuery.isFetchingNextPage}
            onClick={loadMoreAudios}
          />
        </div>
      )}
    </div>
  );
}
