// components/AudioEditor/AudioClip.tsx
import React, { useRef, useCallback, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { WaveformCanvas } from './WaveformCanvas';
import { AudioClipUI } from './AudioClipUI';
import { ClipEditToolbar } from './ClipEditToolbar';
import type { TimelineClip } from './types';
import { useAudioEditorStore } from './store';

const CLIP_HEIGHT = 72;
const HANDLE_WIDTH = 8;
const MIN_CLIP_WIDTH = 20;

interface AudioClipProps {
  clip: TimelineClip;
  overlapIndex?: number;
  pixelsPerSecond: number;
  isSelected: boolean;
  showEditToolbar: boolean;
  onDelete: (id: string) => void;
  onSplit: (id: string, atTime: number) => void;
  onCopy: (id: string) => void;
  onSelect: (id: string | null) => void;
  onSeek: (time: number) => void;
  onResizeHead: (id: string, newTrimStart: number) => void;
  onResizeTail: (id: string, newTrimEnd: number) => void;
  onCloseToolbar: () => void;
  onOpenToolbar: (id: string, position: { x: number; y: number }) => void;
}

export const AudioClip = React.memo(function AudioClip({
  clip, overlapIndex = 0, pixelsPerSecond, isSelected, showEditToolbar,
  onDelete, onSplit, onCopy, onSelect, onSeek,
  onResizeHead, onResizeTail, onCloseToolbar, onOpenToolbar,
}: AudioClipProps) {
  const clipRef = useRef<HTMLDivElement>(null);
  const [toolbarPosition, setToolbarPosition] = useState({ x: 0, y: 0 });

  const left = clip.startTime * pixelsPerSecond;
  const clipDuration = clip.endTime - clip.startTime;
  const width = Math.max(MIN_CLIP_WIDTH, clipDuration * pixelsPerSecond);

  // DnD draggable
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: clip.id,
    data: { type: 'clip', clip },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  // Head resize
  const handleHeadMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startTrimStart = clip.trimStart;

    const onMouseMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const deltaSec = dx / pixelsPerSecond;
      const newTrimStart = Math.max(0, startTrimStart + deltaSec);
      onResizeHead(clip.id, newTrimStart);
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [clip.id, clip.trimStart, pixelsPerSecond, onResizeHead]);

  // Tail resize
  const handleTailMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startTrimEnd = clip.trimEnd;

    const onMouseMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const deltaSec = dx / pixelsPerSecond;
      const newTrimEnd = Math.max(0, startTrimEnd - deltaSec);
      onResizeTail(clip.id, newTrimEnd);
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, [clip.id, clip.trimEnd, pixelsPerSecond, onResizeTail]);

  // Click to open edit toolbar and seek to click position
  const handleClick = useCallback((e: React.MouseEvent) => {
    if (isDragging) return;
    onSelect(clip.id);

    if (clipRef.current) {
      const rect = clipRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const timeOffset = clickX / pixelsPerSecond;
      onSeek(Math.max(0, clip.startTime + timeOffset));

      const pos = {
        x: clickX + (left % 1),
        y: CLIP_HEIGHT,
      };
      setToolbarPosition(pos);
      onOpenToolbar(clip.id, pos);
    }
  }, [clip.id, clip.startTime, pixelsPerSecond, isDragging, left, onSelect, onSeek, onOpenToolbar]);

  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        (clipRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }}
      className={`absolute select-none group ${isDragging ? 'opacity-70 z-50' : showEditToolbar ? 'z-40' : 'z-10'}`}
      style={{ left, width, top: 4 + overlapIndex * 20, ...style }}
      {...attributes}
    >
      {/* Main clip body */}
      <AudioClipUI
        name={clip.name}
        duration={clipDuration}
        isSelected={isSelected}
        height={CLIP_HEIGHT}
        waveformNode={
          <WaveformCanvas
            clipId={clip.id}
            url={clip.url}
            arrayBuffer={clip.arrayBuffer}
            width={width}
            height={CLIP_HEIGHT}
            trimStart={clip.trimStart}
            trimEnd={clip.trimEnd}
            sourceDuration={clip.sourceDuration}
          />
        }
        cursorNode={
          <AudioClipCursor 
            startTime={clip.startTime} 
            endTime={clip.endTime} 
            pixelsPerSecond={pixelsPerSecond} 
          />
        }
        {...listeners}
        onClick={handleClick}
      />

      {/* Head resize handle */}
      <div
        className="absolute top-1 left-0 z-20 cursor-ew-resize opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
        style={{ width: HANDLE_WIDTH, height: CLIP_HEIGHT }}
        onMouseDown={handleHeadMouseDown}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-1 h-8 rounded-full bg-primary/60 hover:bg-primary transition-colors" />
      </div>

      {/* Tail resize handle */}
      <div
        className="absolute top-1 right-0 z-20 cursor-ew-resize opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
        style={{ width: HANDLE_WIDTH, height: CLIP_HEIGHT }}
        onMouseDown={handleTailMouseDown}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-1 h-8 rounded-full bg-primary/60 hover:bg-primary transition-colors" />
      </div>

      {/* Edit toolbar */}
      {showEditToolbar && (
        <AudioClipToolbarWrapper
          clip={clip}
          position={toolbarPosition}
          onDelete={onDelete}
          onSplit={onSplit}
          onCopy={onCopy}
          onClose={onCloseToolbar}
        />
      )}
    </div>
  );
});

// Lightweight sub-component for the cursor to re-render independently at 60fps
const AudioClipCursor = React.memo(({ startTime, endTime, pixelsPerSecond }: { startTime: number, endTime: number, pixelsPerSecond: number }) => {
  const currentTime = useAudioEditorStore(state => state.currentTime);
  const isCursorInClip = currentTime >= startTime && currentTime <= endTime;
  const cursorRelX = (currentTime - startTime) * pixelsPerSecond;
  
  if (!isCursorInClip) return null;
  return (
    <div
      className="absolute top-0 bottom-0 w-px bg-primary/50 z-10 pointer-events-none"
      style={{ left: cursorRelX }}
    />
  );
});

// Lightweight sub-component for the toolbar to re-render independently at 60fps
const AudioClipToolbarWrapper = React.memo(({ 
  clip, position, onDelete, onSplit, onCopy, onClose 
}: { 
  clip: TimelineClip, position: {x: number, y: number}, 
  onDelete: (id: string) => void, onSplit: (id: string, time: number) => void, 
  onCopy: (id: string) => void, onClose: () => void 
}) => {
  const currentTime = useAudioEditorStore(state => state.currentTime);
  const isCursorInClip = currentTime >= clip.startTime && currentTime <= clip.endTime;

  if (!isCursorInClip) return null;
  return (
    <ClipEditToolbar
      position={position}
      onDelete={() => onDelete(clip.id)}
      onSplit={() => onSplit(clip.id, currentTime)}
      onCopy={() => onCopy(clip.id)}
      onClose={onClose}
    />
  );
});
