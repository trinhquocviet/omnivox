import { StoryList } from './_components/StoryList';
import { NewStoryModal } from './_components/NewStoryModal';
import { useStoriesQuery } from '@/hooks/useStoriesQuery';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';
import { LoadMoreButton } from '@/components/common/LoadMoreButton';
import { useCallback } from 'react';

export default function StoriesPage() {
  const { stories, isLoading, hasNextPage, isFetchingNextPage, loadMore } = useStoriesQuery();

  const handlePlay = useCallback((story: any) => {
    if (story.builtAudioPath) {
      useAudioPlayerStore.getState().showPlayer(story.builtAudioPath, story.title, { autoStart: true });
    }
  }, []);

  const handleOptions = useCallback((id: string | number) => {
    console.log('Options', id);
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-32 w-full relative">
      <StoryList
        stories={stories || []}
        isLoading={isLoading && stories.length === 0}
        onPlay={handlePlay}
        onOptions={handleOptions}
      />

      {stories.length > 0 && (
        <LoadMoreButton
          hasMore={!!hasNextPage}
          isLoading={isFetchingNextPage}
          onClick={loadMore}
        />
      )}

      <NewStoryModal />
    </div>
  );
}
