import { Story } from '@/types/stories';
import { Calendar, Play, MoreVertical } from 'lucide-react';
import { navigate } from 'vike/client/router';

interface StoryCardProps {
  story: Story;
  onPlay: (story: Story) => void;
  onOptions: (id: string) => void;
}

export function StoryCard({ story, onPlay, onOptions }: StoryCardProps) {
  return (
    <article
      className="group relative bg-base-100 rounded-2xl p-6 shadow-sm border border-base-200 transition-all hover:shadow-md flex items-center gap-6 overflow-hidden cursor-pointer"
      onClick={() => navigate(`/stories/${story.id}`)}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent to-base-200/50 opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="relative flex-1 min-w-0">
        <h3 className="text-xl font-semibold truncate mb-1 group-hover:text-primary transition-colors">
          {story.title}
        </h3>
        {story.description && (
          <p className="text-base-content/70 line-clamp-2 text-sm mb-3">
            {story.description}
          </p>
        )}

        <div className="flex items-center gap-4 text-sm text-base-content/60">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            Last updated: {new Date(story.updatedAt).toLocaleDateString()}
          </div>
        </div>
      </div>

      <div className="relative flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        {story.builtAudioPath && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPlay(story);
            }}
            className="btn btn-primary btn-circle shadow-sm"
            title="Play Story"
          >
            <Play className="w-5 h-5 fill-current" />
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOptions(story.id);
          }}
          className="btn btn-ghost btn-circle text-base-content/70"
          title="More Options"
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>
    </article>
  );
}
