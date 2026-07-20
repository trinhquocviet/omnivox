import { Play, Loader2, AlertCircle } from 'lucide-react';
import { clsx } from 'clsx';
import { GenerationStatus, isProcessingStatus } from '@/types/synthesis';

interface CardPlayButtonProps {
  status: GenerationStatus;
  progress?: number;
  onPlay: () => void;
}

export function CardPlayButton({ status, progress = 0, onPlay }: CardPlayButtonProps) {
  const isCompleted = status === GenerationStatus.Completed;
  const isProcessing = isProcessingStatus(status);
  const isFailed = status === GenerationStatus.Failed;

  const renderIcon = () => {
    if (isCompleted) return <Play className="w-5" />;
    if (isProcessing) return <Loader2 className="w-5 animate-spin" />;
    if (isFailed) return <AlertCircle className="w-5" />;
    return null;
  };

  return (
    <button
      className={clsx("btn btn-circle flex-shrink-0 mt-1 relative", {
        "btn-primary btn-soft": isCompleted,
        "btn-info btn-soft pointer-events-none": isProcessing,
        "btn-error btn-soft pointer-events-none": isFailed
      })}
      onClick={onPlay}
    >
      {renderIcon()}
      {isProcessing && progress > 0 && (
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-info whitespace-nowrap">
          {Math.round(progress)}%
        </div>
      )}
    </button>
  );
}
