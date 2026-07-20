import { memo } from 'react';
import {
  Play, Pause, SkipBack, SkipForward,
  ZoomIn, ZoomOut, Download, Loader2
} from 'lucide-react';
import { useAudioEditorStore } from './store';
import { formatTimePrecise } from '@/utils/timeFormat';

interface ToolbarProps {
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomChange: (index: number) => void;
  onZoomReset: () => void;
  zoomIndex: number;
  maxZoomIndex: number;
  zoomLabel?: string;
  onExport: () => void;
  canZoomIn: boolean;
  canZoomOut: boolean;
  isExporting: boolean;
  duration: number;
}



export const Toolbar = memo(function Toolbar({
  onPlay, onPause, onNext, onPrev,
  onZoomIn, onZoomOut, onZoomChange, onZoomReset, onExport,
  canZoomIn, canZoomOut, isExporting,
  zoomIndex, maxZoomIndex, zoomLabel,
  duration,
}: ToolbarProps) {
  const currentTime = useAudioEditorStore(state => state.currentTime);
  const isPlaying = useAudioEditorStore(state => state.isPlaying);

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-base-200 border-b border-base-300 select-none">
      {/* Transport controls */}
      <div className="flex items-center gap-1">
        <button
          className="btn btn-sm btn-ghost btn-circle"
          onClick={onPrev}
          aria-label="Play previous"
          title="Previous clip"
        >
          <SkipBack size={16} />
        </button>

        <button
          className="btn btn-sm btn-ghost btn-soft btn-circle"
          onClick={isPlaying ? onPause : onPlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>

        <button
          className="btn btn-sm btn-ghost btn-circle"
          onClick={onNext}
          aria-label="Play next"
          title="Next clip"
        >
          <SkipForward size={16} />
        </button>
      </div>

      {/* Time display */}
      <div className="font-mono text-sm tabular-nums text-base-content/70 min-w-[100px]">
        {formatTimePrecise(currentTime)}
        {duration > 0 && (
          <span className="text-base-content/40"> / {formatTimePrecise(duration)}</span>
        )}
      </div>

      <div className="flex-1" />

      {/* Zoom controls */}
      <div className="flex items-center gap-1">
        <button
          className="btn btn-xs btn-ghost btn-circle"
          onClick={onZoomOut}
          disabled={!canZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut size={14} />
        </button>

        <input
          type="range"
          aria-label="Zoom level"
          min={0}
          max={maxZoomIndex}
          step={1}
          value={zoomIndex}
          onChange={(e) => onZoomChange(Number(e.target.value))}
          className="w-32 h-[2px] bg-base-content/20 text-primary appearance-none outline-none cursor-pointer
              [&::-webkit-slider-thumb]:appearance-none 
              [&::-webkit-slider-thumb]:w-[3px] 
              [&::-webkit-slider-thumb]:h-3.5 
              [&::-webkit-slider-thumb]:bg-primary 
              [&::-webkit-slider-thumb]:rounded-sm
              [&::-moz-range-thumb]:appearance-none 
              [&::-moz-range-thumb]:w-[3px] 
              [&::-moz-range-thumb]:h-3.5 
              [&::-moz-range-thumb]:bg-primary
              [&::-moz-range-thumb]:rounded-sm
              [&::-moz-range-thumb]:border-none"
          style={{
            backgroundImage: maxZoomIndex > 0 ? `linear-gradient(to right, currentColor ${(zoomIndex / maxZoomIndex) * 100}%, transparent ${(zoomIndex / maxZoomIndex) * 100}%)` : undefined
          }}
        />

        <button
          className="btn btn-xs btn-ghost btn-circle"
          onClick={onZoomIn}
          disabled={!canZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn size={14} />
        </button>

        {zoomLabel && (
          <button
            className="text-[10px] font-mono text-base-content/60 w-8 text-center select-none ml-1 hover:text-base-content hover:bg-base-300 rounded px-1 py-0.5 transition-colors cursor-pointer"
            onClick={onZoomReset}
            title="Reset zoom to default"
            aria-label="Reset zoom"
          >
            {zoomLabel}
          </button>
        )}
      </div>

      <div className="w-px h-6 bg-base-300 mx-1" />

      {/* Export */}
      <button
        className="btn btn-sm btn-circle btn-soft btn-primary"
        onClick={onExport}
        disabled={isExporting || duration === 0}
        aria-label="Export"
        title="Export as WAV"
      >
        {isExporting ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Download size={14} />
        )}
      </button>
    </div>
  );
});
