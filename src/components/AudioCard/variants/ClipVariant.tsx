import { forwardRef, memo } from 'react';
import { GripVertical } from 'lucide-react';
import { GenerationStatus } from '@/types/synthesis';
import { ClipVariantProps } from '../types';
import { ClipActions } from '../actions/ClipActions';
import clsx from 'clsx';
import { useStoryResources } from '@/hooks/useStoryResources';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';

export const ClipVariant = memo(forwardRef<HTMLDivElement, Omit<ClipVariantProps, 'variant'>>(
  ({ item, className = '', style, dragHandleProps }, ref) => {
    const displayName = item?.name || item?.text || 'Untitled Audio';
    const displayStatus = (item?.status && item?.status !== GenerationStatus.Completed) ? item?.status : item?.modelName;

    // Use story resources hook if a storyId is provided, otherwise we can't remove
    const { removeResourceMutation } = useStoryResources(item?.storyId || '');
    const { showPlayer } = useAudioPlayerStore();

    const handlePreview = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (item.audioPath) {
        showPlayer(item.audioPath, displayName, { autoStart: true });
      }
    };

    const handleRemove = async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (item?.storyId && item?.id) {
        await removeResourceMutation.mutateAsync(item.id);
      }
    };

    return (
      <div
        ref={ref}
        style={style}
        className={clsx("group relative flex-none h-24 rounded-xl border p-3 flex items-start gap-2", className)}
      >
        <div
          draggable="true"
          className="mt-0.5 text-base-content/30 cursor-grab active:cursor-grabbing shrink-0"
          {...dragHandleProps}
        >
          <GripVertical className="size-4" />
        </div>

        <div className="flex-1 min-w-0 h-full flex flex-col justify-between">
          <p className="text-xs font-medium line-clamp-2 leading-snug break-words" title={displayName}>
            {displayName}
          </p>

          <div className="flex flex-col gap-0.5 text-[10px] font-mono mt-1">
            {[
              item?.profileTitle && (
                <span key="profile" className="opacity-80 truncate">
                  {item.profileTitle}
                </span>
              ),
              <span key="status" className="opacity-60">
                {displayStatus}
              </span>
            ].filter(Boolean)}
          </div>
        </div>

        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <ClipActions
            status={item?.status}
            onPreview={handlePreview}
            onRemove={handleRemove}
          />
        </div>
      </div>
    );
  }
));
ClipVariant.displayName = 'ClipVariant';
