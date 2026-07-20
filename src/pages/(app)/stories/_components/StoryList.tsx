import { Story } from '@/types/stories';
import { StoryCard } from './StoryCard';
import { StoryCardSkeleton } from './StoryCardSkeleton';
import { StoriesEmptyState } from './StoriesEmptyState';

interface StoryListProps {
  stories: Story[];
  isLoading: boolean;
  onPlay: (story: Story) => void;
  onOptions: (id: string) => void;
}

export function StoryList({ stories, isLoading, onPlay, onOptions }: StoryListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((key) => (
          <StoryCardSkeleton key={key} />
        ))}
      </div>
    );
  }

  if (stories.length === 0) {
    return <StoriesEmptyState />;
  }

  return (
    <div className="flex flex-col gap-4">
      {stories.map((story) => (
        <StoryCard 
          key={story.id} 
          story={story} 
          onPlay={onPlay} 
          onOptions={onOptions} 
        />
      ))}
    </div>
  );
}
