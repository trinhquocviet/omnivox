import { memo } from 'react';
import { Play, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import { GenerationStatus } from '@/types/synthesis';

interface ClipActionsProps {
  status?: GenerationStatus;
  isOverlay?: boolean;
  onPreview?: (e: React.MouseEvent) => void;
  onRemove?: (e: React.MouseEvent) => void;
}

export const ClipActions = memo(function ClipActions({ status, isOverlay, onPreview, onRemove }: ClipActionsProps) {
  const isCompleted = status === GenerationStatus.Completed;

  return (
    <div className={clsx("flex items-center gap-1", { "opacity-50": isOverlay })}>
      {(!status || isCompleted) && (
        <button
          className="btn btn-xs btn-primary btn-soft btn-circle"
          onClick={onPreview}
          disabled={isOverlay}
          title="Preview"
        >
          <Play className="size-3.5" />
        </button>
      )}
      {onRemove && (
        <button
          className="btn btn-xs btn-ghost btn-circle text-error/70 hover:text-error hover:bg-error/10"
          onClick={onRemove}
          disabled={isOverlay}
          title="Remove from story"
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
    </div>
  );
});
