import { Plus } from 'lucide-react';
import { useStoriesQuery } from '@/hooks/useStoriesQuery';

export function StoriesHeaderActions() {
  const { stories, isLoading } = useStoriesQuery();

  return (
    <div className="flex items-center gap-4">
      <span className="text-sm font-medium text-base-content/60">
        {isLoading && stories.length === 0 ? '-' : (stories?.length || 0)} stories
      </span>
      <button 
        className="btn btn-primary rounded-full shadow-md shadow-primary/20"
        onClick={() => {
          const modal = document.getElementById('new-story-modal') as HTMLDialogElement | null;
          if (modal) modal.showModal();
        }}
        disabled={isLoading && stories.length === 0}
      >
        <Plus size={18} /> New Story
      </button>
    </div>
  );
}
