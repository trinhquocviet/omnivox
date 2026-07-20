import { useState, RefObject } from 'react';
import { DragStartEvent, DragOverEvent, DragEndEvent } from '@dnd-kit/core';
import { getAudioDurationMs } from '@/commands/audio';
import { useAudioEditorStore } from '../_components/AudioEditor/store';
import { AudioResource, TimelineClip } from '../_components/AudioEditor/types';
import { AudioSynthesis } from '@/types/synthesis';

export function useStoryDragAndDrop(durationCache: RefObject<Record<string, number>>) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<TimelineClip | AudioSynthesis | null>(null);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [isOverTimeline, setIsOverTimeline] = useState(false);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
    setActiveItem(event.active.data.current?.item || event.active.data.current?.clip);
    setActiveType(event.active.data.current?.type);
    setIsOverTimeline(false);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    if (over && String(over.id) === 'timeline-track') {
      setIsOverTimeline(true);
    } else {
      setIsOverTimeline(false);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    setActiveItem(null);
    setActiveType(null);
    setIsOverTimeline(false);

    const { active, over } = event;
    if (!over) return;

    const trackId = String(over.id);
    const isFromLibrary = String(active.id).startsWith('lib_');
    const { pixelsPerSecond, addClip, moveClip } = useAudioEditorStore.getState();

    if (trackId === 'timeline-track') {
      const dropX = active.rect.current.translated && over.rect
        ? (active.rect.current.translated.left - over.rect.left)
        : 0;

      let dropTime = Math.max(0, dropX / pixelsPerSecond);
      if (isNaN(dropTime) || !isFinite(dropTime)) dropTime = 0;

      if (isFromLibrary) {
        // Dropping from library to timeline
        const item = active.data.current?.item;
        if (!item) return;

        const cachedDurationMs = durationCache.current[item.generationId];
        let duration = (item.durationMs || cachedDurationMs || 3000) / 1000;
        if (isNaN(duration) || !isFinite(duration) || duration <= 0) duration = 3;

        // Security: validate output path
        const url = typeof item.outputPath === 'string' ? item.outputPath.trim() : '';

        const resource: AudioResource = {
          id: `res_${item.id}_${Date.now()}`,
          audioSynthesisId: item.id,
          name: item.text?.length > 20 ? item.text.slice(0, 20) + '...' : (item.text || 'Unknown Audio'),
          url,
          duration: duration,
        };

        addClip(resource, dropTime);

        if (!item.durationMs && !cachedDurationMs && item.outputPath) {
          getAudioDurationMs(item.outputPath)
            .catch(err => console.error("Failed to load duration for drop:", err));
        }

        setActiveItem(null);
      } else if (active.data.current?.type === 'clip') {
        // Moving an existing clip within the timeline
        const clip = active.data.current.clip;
        moveClip(clip.id, dropTime);
      }
    }
  };

  return {
    activeId,
    activeItem,
    activeType,
    isOverTimeline,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
  };
}
