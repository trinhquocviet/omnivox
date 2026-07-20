// components/AudioEditor/Timeline.tsx
import React, { useRef, useCallback } from 'react';
import { useDroppable } from '@dnd-kit/core';

import { AudioClip } from './AudioClip';
import type { TimelineClip } from './types';

const TRACK_HEIGHT = 90;
const TRACK_PADDING = 16;

interface TimelineProps {
  clips: TimelineClip[];
  pixelsPerSecond: number;
  duration: number;
  scrollLeft: number;
  selectedClipId: string | null;
  editToolbarClipId: string | null;
  onSeek: (time: number) => void;
  onSelectClip: (id: string | null) => void;
  onDeleteClip: (id: string) => void;
  onSplitClip: (id: string, atTime: number) => void;
  onCopyClip: (id: string) => void;
  onResizeHead: (id: string, newTrimStart: number) => void;
  onResizeTail: (id: string, newTrimEnd: number) => void;
  onCloseToolbar: () => void;
  onOpenToolbar: (id: string, position: { x: number; y: number }) => void;
  onScrollChange: (scrollLeft: number) => void;
  width: number;
}

export const Timeline = React.memo(function Timeline({
  clips, pixelsPerSecond, duration, scrollLeft,
  selectedClipId, editToolbarClipId, width,
  onSeek, onSelectClip, onDeleteClip, onSplitClip, onCopyClip,
  onResizeHead, onResizeTail, onCloseToolbar, onOpenToolbar, onScrollChange,
}: TimelineProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Sync scroll from minimap or other external sources
  React.useEffect(() => {
    if (scrollContainerRef.current && scrollContainerRef.current.scrollLeft !== scrollLeft) {
      scrollContainerRef.current.scrollLeft = scrollLeft;
    }
  }, [scrollLeft]);

  // DnD drop target
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: 'timeline-track' });

  const handleScroll = useCallback(() => {
    if (scrollContainerRef.current) {
      onScrollChange(scrollContainerRef.current.scrollLeft);
    }
  }, [onScrollChange]);

  // Click on empty timeline to seek
  const handleTrackClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Don't seek if clicking on a clip
    if (target.closest('[data-clip]')) return;

    if (!scrollContainerRef.current) return;
    const rect = scrollContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left + scrollContainerRef.current.scrollLeft;
    const time = Math.max(0, x / pixelsPerSecond);
    onSeek(time);
  }, [pixelsPerSecond, onSeek]);

  // Calculate overlaps for visual stacking
  const sortedClipsForOverlap = [...clips].sort((a, b) => a.startTime - b.startTime);
  const trackEnds: number[] = [];
  const clipOverlapMap = new Map<string, number>();

  sortedClipsForOverlap.forEach(clip => {
    let assignedTrack = -1;
    for (let i = 0; i < trackEnds.length; i++) {
      if (trackEnds[i]! <= clip.startTime) {
        assignedTrack = i;
        trackEnds[i] = clip.endTime;
        break;
      }
    }
    if (assignedTrack === -1) {
      assignedTrack = trackEnds.length;
      trackEnds.push(clip.endTime);
    }
    clipOverlapMap.set(clip.id, assignedTrack);
  });

  const maxOverlap = Math.max(0, trackEnds.length - 1);
  const dynamicTrackHeight = Math.max(TRACK_HEIGHT, 72 + maxOverlap * 20 + 8);

  return (
    <div
      ref={scrollContainerRef}
      className="overflow-x-auto overflow-y-hidden bg-base-100 relative [&::-webkit-scrollbar]:hidden"
      onScroll={handleScroll}
      style={{ 
        minHeight: dynamicTrackHeight + TRACK_PADDING * 2,
        scrollbarWidth: 'none',
        msOverflowStyle: 'none'
      }}
    >
      {/* Inner scrollable area */}
      <div
        ref={setDropRef}
        className={`relative transition-colors ${isOver ? 'bg-primary/5' : ''}`}
        style={{
          width: width,
          height: dynamicTrackHeight + TRACK_PADDING * 2,
          paddingTop: TRACK_PADDING,
        }}
        onClick={handleTrackClick}
      >
        {/* Track lane background */}
        <div
          className="absolute rounded-lg bg-base-200/50 border border-base-300/50"
          style={{
            left: 0,
            top: TRACK_PADDING,
            width: width,
            height: dynamicTrackHeight,
          }}
        />

        {/* Grid lines (every tick) */}
        <GridLines
          totalWidth={width}
          height={dynamicTrackHeight + TRACK_PADDING * 2}
          pixelsPerSecond={pixelsPerSecond}
          duration={duration}
        />

        {/* Clips */}
        {clips.map(clip => (
          <div key={clip.id} data-clip={clip.id}>
            <AudioClip
              clip={clip}
              overlapIndex={clipOverlapMap.get(clip.id) || 0}
              pixelsPerSecond={pixelsPerSecond}
              isSelected={selectedClipId === clip.id}
              showEditToolbar={editToolbarClipId === clip.id}
              onDelete={onDeleteClip}
              onSplit={onSplitClip}
              onCopy={onCopyClip}
              onSelect={onSelectClip}
              onSeek={onSeek}
              onResizeHead={onResizeHead}
              onResizeTail={onResizeTail}
              onCloseToolbar={onCloseToolbar}
              onOpenToolbar={onOpenToolbar}
            />
          </div>
        ))}

        {/* Empty state hint */}
        {clips.length === 0 && (
          <div
            className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity
              ${isOver ? 'opacity-100' : 'opacity-50'}`}
          >
            <div className="text-center">
              <p className="text-sm text-base-content/40">
                {isOver ? 'Drop to add clip' : 'Drag audio here to start'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

// Subtle grid lines in the track background
function GridLines({
  totalWidth, height, pixelsPerSecond, duration,
}: { totalWidth: number; height: number; pixelsPerSecond: number; duration: number }) {
  const interval = pixelsPerSecond; // 1s grid
  const lines: number[] = [];
  const count = Math.ceil(totalWidth / interval);
  for (let i = 1; i <= count; i++) {
    lines.push(i * interval);
  }

  return (
    <>
      {lines.map(x => (
        <div
          key={x}
          className="absolute top-0 bottom-0 w-px bg-base-300/40 pointer-events-none"
          style={{ left: x }}
        />
      ))}
    </>
  );
}
