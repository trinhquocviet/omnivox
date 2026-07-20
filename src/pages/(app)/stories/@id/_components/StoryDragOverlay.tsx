import { DragOverlay } from '@dnd-kit/core';
import { AudioCard } from '@/components/AudioCard';
import { AudioClipUI } from './AudioEditor/AudioClipUI';

interface StoryDragOverlayProps {
  activeId: string | null;
  activeType: string | null;
  activeItem: any;
  isOverTimeline: boolean;
}

function TimelineStyleOverlay({ item, minWidth = '150px', height = '60px' }: { item: any, minWidth?: string, height?: string }) {
  // item can be a library clip or timeline clip
  const name = item?.name || item?.text || item?.label || 'Audio';
  const duration = item?.duration || item?.sourceDuration; // Attempt to get duration if available
  
  return (
    <AudioClipUI
      name={name}
      duration={duration}
      isOverlay
      height={height}
      style={{ minWidth, width: minWidth, display: 'block' }}
    />
  );
}

function ResourceStyleOverlay({ item }: { item: any }) {
  return (
    <AudioCard 
      variant="clip" 
      item={item} 
      className="w-[280px] bg-base-100 border-primary shadow-2xl opacity-90 scale-105 transform-gpu cursor-grabbing" 
    />
  );
}

export function StoryDragOverlay({ activeId, activeType, activeItem, isOverTimeline }: StoryDragOverlayProps) {
  if (!activeId || !activeItem) return null;

  return (
    <DragOverlay dropAnimation={null} zIndex={9999}>
      {activeType === 'library_clip' && (
        isOverTimeline ? (
          <TimelineStyleOverlay item={activeItem} />
        ) : (
          <ResourceStyleOverlay item={activeItem} />
        )
      )}
      {activeType === 'timeline_clip' && (
        <TimelineStyleOverlay
          item={activeItem}
          minWidth="100px"
          height="calc(100% - 16px)"
        />
      )}
    </DragOverlay>
  );
}
