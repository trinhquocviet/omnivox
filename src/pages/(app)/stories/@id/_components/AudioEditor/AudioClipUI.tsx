import { forwardRef } from 'react';

export interface AudioClipUIProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  duration?: number;
  isSelected?: boolean;
  isOverlay?: boolean;
  height?: number | string;
  waveformNode?: React.ReactNode;
  cursorNode?: React.ReactNode;
}

export const AudioClipUI = forwardRef<HTMLDivElement, AudioClipUIProps>(
  ({ name, duration, isSelected, isOverlay, height = 72, waveformNode, cursorNode, className = '', style, ...props }, ref) => {

    // When used as an overlay, we might want slightly different classes (like opacity/shadow)
    const baseClasses = `relative rounded-md overflow-hidden border transition-all ${isOverlay ? 'cursor-grabbing opacity-90 scale-105 shadow-xl' : 'cursor-grab active:cursor-grabbing'}`;
    const selectionClasses = isSelected || isOverlay
      ? 'border-primary shadow-md shadow-primary/20'
      : 'border-base-300 hover:border-primary/50';

    return (
      <div
        ref={ref}
        className={`${baseClasses} ${selectionClasses} bg-base-100 ${className}`}
        style={{ height, ...style }}
        {...props}
      >
        {/* Waveform */}
        {waveformNode && (
          <div className="absolute inset-0 pointer-events-none">
            {waveformNode}
          </div>
        )}

        {/* Cursor position indicator within clip */}
        {cursorNode}

        {/* Clip label */}
        <div className="absolute top-0 left-0 right-0 px-2 py-0.5 bg-gradient-to-b from-base-100/80 to-transparent pointer-events-none z-10">
          <span className="text-[11px] font-medium text-base-content/80 truncate block leading-tight">
            {name}
          </span>
        </div>

        {/* Clip duration (time) */}
        {duration !== undefined && (
          <div className="absolute bottom-0 left-0 px-2 py-0.5 pointer-events-none z-10">
            <span className="text-[10px] text-base-content/60 tabular-nums font-medium bg-base-100/60 px-1 rounded-sm">
              {duration.toFixed(1)}s
            </span>
          </div>
        )}
      </div>
    );
  }
);

AudioClipUI.displayName = 'AudioClipUI';
