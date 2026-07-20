// components/AudioEditor/Minimap.tsx
import React, { useRef, useCallback, useEffect, useState } from 'react';
import type { TimelineClip } from './types';
import { WaveformCanvas } from './WaveformCanvas';
import { useAudioEditorStore } from './store';

interface MinimapProps {
  clips: TimelineClip[];
  duration: number; // total track logical duration
  scrollLeft: number;
  visibleWidth: number;
  totalTimelineWidth: number;
  onScrollChange: (newScrollLeft: number) => void;
}

export const Minimap = React.memo(function Minimap({
  clips, duration, scrollLeft, visibleWidth, totalTimelineWidth, onScrollChange
}: MinimapProps) {
  const currentTime = useAudioEditorStore(state => state.currentTime);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries[0]) {
        setContainerWidth(entries[0].contentRect.width);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Map main timeline coordinates to minimap coordinates
  const scale = containerWidth > 0 && totalTimelineWidth > 0 ? containerWidth / totalTimelineWidth : 0;
  const viewportLeft = scrollLeft * scale;
  const viewportWidth = visibleWidth * scale;

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (!containerRef.current || scale === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    const handleMove = (moveEvent: PointerEvent) => {
      let x = moveEvent.clientX - rect.left;
      x = Math.max(0, Math.min(x, rect.width));
      // Center the viewport on the cursor
      const targetScrollLeft = (x / scale) - (visibleWidth / 2);
      onScrollChange(Math.max(0, Math.min(targetScrollLeft, totalTimelineWidth - visibleWidth)));
    };
    handleMove(e.nativeEvent);

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  }, [scale, visibleWidth, totalTimelineWidth, onScrollChange]);

  // Pixels per second mapped strictly to the minimap's coordinate space
  // We want the total duration of the track (e.g. max end time + 10 padding) to fit inside containerWidth
  const totalDuration = duration + 10;
  const minimapPixelsPerSecond = containerWidth / totalDuration;

  return (
    <div 
      ref={containerRef}
      className="h-6 bg-base-300 relative shrink-0 border-t border-base-200 cursor-pointer overflow-hidden group"
      onPointerDown={handlePointerDown}
    >
      {/* Waveforms */}
      {clips.map(clip => {
        const left = clip.startTime * minimapPixelsPerSecond;
        const width = (clip.endTime - clip.startTime) * minimapPixelsPerSecond;
        if (width <= 0) return null;
        return (
          <div 
            key={clip.id} 
            className="absolute top-0 h-full opacity-80 pointer-events-none bg-base-content/10 rounded-sm"
            style={{ left, width }}
          >
            <WaveformCanvas
              clipId={clip.id}
              url={clip.url}
              arrayBuffer={clip.arrayBuffer}
              width={width}
              height={24}
              trimStart={clip.trimStart}
              trimEnd={clip.trimEnd}
              sourceDuration={clip.sourceDuration}
            />
          </div>
        );
      })}

      {/* Viewport Overlay */}
      {containerWidth > 0 && totalTimelineWidth > 0 && (
        <div 
          className="absolute top-0 h-full border-2 border-primary/50 bg-primary/10 cursor-grab active:cursor-grabbing hover:bg-primary/20 pointer-events-none transition-colors"
          style={{ left: viewportLeft, width: viewportWidth }}
        />
      )}

      {/* Playhead Cursor */}
      <div 
        className="absolute top-0 h-full w-[2px] bg-primary pointer-events-none z-10"
        style={{ left: currentTime * minimapPixelsPerSecond }}
      />
    </div>
  );
});
