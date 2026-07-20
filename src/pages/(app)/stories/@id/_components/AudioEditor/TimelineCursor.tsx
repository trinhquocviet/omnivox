// components/AudioEditor/TimelineCursor.tsx
import React, { useCallback, useRef } from 'react';
import { useAudioEditorStore } from './store';

interface TimelineCursorProps {

  pixelsPerSecond: number;
  height: number | string;
  duration: number;
  onSeek: (time: number) => void;
  scrollLeft: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export const TimelineCursor = React.memo(function TimelineCursor({
  pixelsPerSecond, height, duration, onSeek, scrollLeft, containerRef,
}: TimelineCursorProps) {
  const currentTime = useAudioEditorStore(state => state.currentTime);
  const isDraggingRef = useRef(false);
  const left = currentTime * pixelsPerSecond - scrollLeft;

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingRef.current = true;

    const onMouseMove = (ev: MouseEvent) => {
      if (!isDraggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = ev.clientX - rect.left + scrollLeft;
      const time = Math.max(0, Math.min(x / pixelsPerSecond, duration || 999));
      onSeek(time);
    };

    const onMouseUp = () => {
      isDraggingRef.current = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [pixelsPerSecond, duration, onSeek, containerRef, scrollLeft]);

  return (
    <div
      className="absolute top-0 z-30 pointer-events-none"
      style={{ left, height }}
    >
      {/* Cursor line */}
      <div
        className="absolute top-0 w-px bg-primary opacity-80"
        style={{ height, left: 0 }}
      />

      {/* Draggable head (diamond shape) */}
      <div
        className="absolute -top-1 -left-1.5 w-3 h-3 bg-primary rotate-45 cursor-col-resize pointer-events-auto"
        onMouseDown={handleMouseDown}
      />
    </div>
  );
});
