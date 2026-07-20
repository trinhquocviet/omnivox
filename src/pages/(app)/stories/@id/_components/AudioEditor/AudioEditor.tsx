// components/AudioEditor/AudioEditor.tsx
import { useState, useCallback, useRef, useEffect } from 'react';
import { Toolbar } from './Toolbar';
import { TimeRuler } from './TimeRuler';
import { Timeline } from './Timeline';
import { TimelineCursor } from './TimelineCursor';
import { Minimap } from './Minimap';
import { useAudioEditorStore, ZOOM_STEPS, ZOOM_LABELS, DEFAULT_ZOOM_IDX } from './store';
import { useShallow } from 'zustand/react/shallow';
import { useAudioPlayback } from './_hooks';
import { useExport } from './_hooks';
import toast from 'react-hot-toast/headless';

export function AudioEditor({ storyName }: { storyName?: string | undefined }) {
  const [scrollLeft, setScrollLeft] = useState(0);
  const [visibleWidth, setVisibleWidth] = useState(0);
  const rulerRef = useRef<HTMLDivElement>(null);
  const timelineAreaRef = useRef<HTMLDivElement>(null);

  const {
    clips, duration, pixelsPerSecond, zoomIndex,
    selectedClipId, editToolbarClipId,
    addClip, removeClip, moveClip, splitClip, copyClip,
    resizeClipHead, resizeClipTail,
    setCurrentTime, setSelectedClip, setEditToolbarClip,
    zoomIn, zoomOut, setZoomIndex, canZoomIn, canZoomOut,
  } = useAudioEditorStore(useShallow(state => ({
    clips: state.clips, duration: state.duration, pixelsPerSecond: state.pixelsPerSecond, zoomIndex: state.zoomIndex,
    selectedClipId: state.selectedClipId, editToolbarClipId: state.editToolbarClipId,
    addClip: state.addClip, removeClip: state.removeClip, moveClip: state.moveClip, splitClip: state.splitClip, copyClip: state.copyClip,
    resizeClipHead: state.resizeClipHead, resizeClipTail: state.resizeClipTail,
    setCurrentTime: state.setCurrentTime, setSelectedClip: state.setSelectedClip, setEditToolbarClip: state.setEditToolbarClip,
    zoomIn: state.zoomIn, zoomOut: state.zoomOut, setZoomIndex: state.setZoomIndex, canZoomIn: state.canZoomIn, canZoomOut: state.canZoomOut,
  })));

  const { play, pause, seekToClip } = useAudioPlayback();
  const { exportWav, isExporting, error: exportError } = useExport(storyName);

  // Track visible width of the timeline container
  useEffect(() => {
    if (!rulerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries[0]) {
        setVisibleWidth(entries[0].contentRect.width);
      }
    });
    observer.observe(rulerRef.current);
    return () => observer.disconnect();
  }, []);

  // Scroll sync: ruler follows timeline scroll
  const handleScrollChange = useCallback((sl: number) => {
    setScrollLeft(sl);
    if (rulerRef.current) {
      rulerRef.current.scrollLeft = sl;
    }
  }, []);

  const handleExport = useCallback(async () => {
    await exportWav();
    if (!exportError) toast.success('Export complete!');
    else toast.error(exportError);
  }, [exportWav, exportError]);

  const totalTimelineWidth = Math.max((duration + 10) * pixelsPerSecond, visibleWidth || 800);

  return (
    <div className="bg-base-100 overflow-hidden font-sans">
      {/* Toolbar */}
      <Toolbar
        onPlay={play}
        onPause={pause}
        onNext={() => {
          useAudioEditorStore.getState().setIsPlaying(false);
          seekToClip('next');
        }}
        onPrev={() => {
          useAudioEditorStore.getState().setIsPlaying(false);
          seekToClip('prev');
        }}
        onZoomIn={() => {
          useAudioEditorStore.getState().setIsPlaying(false);
          zoomIn();
        }}
        onZoomOut={() => {
          useAudioEditorStore.getState().setIsPlaying(false);
          zoomOut();
        }}
        onZoomChange={(idx) => {
          useAudioEditorStore.getState().setIsPlaying(false);
          setZoomIndex(idx);
        }}
        onZoomReset={() => {
          useAudioEditorStore.getState().setIsPlaying(false);
          setZoomIndex(DEFAULT_ZOOM_IDX);
        }}
        zoomIndex={zoomIndex}
        maxZoomIndex={ZOOM_STEPS.length - 1}
        zoomLabel={ZOOM_LABELS[zoomIndex] ?? ''}
        onExport={() => {
          useAudioEditorStore.getState().setIsPlaying(false);
          handleExport();
        }}
        canZoomIn={canZoomIn()}
        canZoomOut={canZoomOut()}
        isExporting={isExporting}
        duration={duration}
      />

      {/* Main area */}
      <div className="overflow-hidden">
        {/* Timeline area */}
        <div className="overflow-hidden">
          {/* Wrapper for Ruler and Timeline to constrain cursor */}
          <div className="relative overflow-hidden shrink-0" ref={timelineAreaRef}>
            {/* Ruler (non-scrolling wrapper, synced via scrollLeft) */}
          <div
            ref={rulerRef}
            className="overflow-hidden shrink-0"
            style={{ overflowX: 'hidden' }}
          >
            <TimeRuler
              duration={duration + 10}
              pixelsPerSecond={pixelsPerSecond}
              onSeek={setCurrentTime}
              scrollLeft={scrollLeft}
              width={totalTimelineWidth}
            />
          </div>

          {/* Timeline track */}
          <div id="timeline-drop-zone" className="shrink-0">
              <Timeline
              clips={clips}
              pixelsPerSecond={pixelsPerSecond}
              duration={duration}
              width={totalTimelineWidth}
              scrollLeft={scrollLeft}
              selectedClipId={selectedClipId}
              editToolbarClipId={editToolbarClipId}
              onSeek={setCurrentTime}
              onSelectClip={setSelectedClip}
              onDeleteClip={removeClip}
              onSplitClip={splitClip}
              onCopyClip={copyClip}
              onResizeHead={resizeClipHead}
              onResizeTail={resizeClipTail}
              onCloseToolbar={() => setEditToolbarClip(null)}
              onOpenToolbar={(id, pos) => setEditToolbarClip(id, pos)}
              onScrollChange={handleScrollChange}
            />
          </div>

          {/* Global Timeline Cursor */}
          <TimelineCursor
            pixelsPerSecond={pixelsPerSecond}
            height="100%"
            duration={duration}
            onSeek={setCurrentTime}
            scrollLeft={scrollLeft}
            containerRef={timelineAreaRef}
          />
        </div>

        {/* Minimap */}
          <Minimap
            clips={clips}
            duration={duration}
            scrollLeft={scrollLeft}
            visibleWidth={visibleWidth}
            totalTimelineWidth={totalTimelineWidth}
            onScrollChange={handleScrollChange}
          />
        </div>
      </div>
    </div>
  );
}
