import { memo, useMemo } from 'react';
import { Download, RefreshCw, X, Trash2, LucideIcon } from 'lucide-react';
import { GenerationStatus, isProcessingStatus } from '@/types/synthesis';

interface SynthesisActionsProps {
  status: GenerationStatus;
  onDownload?: () => void | Promise<void>;
  onRegenerate?: () => void | Promise<void>;
  onCancel?: () => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
}

interface ActionButtonProps {
  onClick?: (() => void | Promise<void>) | undefined;
  title: string;
  icon: LucideIcon;
  className?: string | undefined;
}

const ActionButton = memo(function ActionButton({ onClick, title, icon: Icon, className = "" }: ActionButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`btn btn-xs btn-circle btn-ghost ${className}`.trim()}
      title={title}
    >
      <Icon className="size-3.5" />
    </button>
  );
});

export const SynthesisActions = memo(function SynthesisActions({
  status,
  onDownload,
  onRegenerate,
  onCancel,
  onDelete
}: SynthesisActionsProps) {
  const isCompleted = status === GenerationStatus.Completed;
  const isFailed = status === GenerationStatus.Failed;
  const isProcessing = isProcessingStatus(status);

  const { showDownload, showRegenerate, showCancel, showDelete } = useMemo(() => ({
    showDownload: isCompleted && Boolean(onDownload),
    showRegenerate: Boolean((isCompleted || isFailed) && onRegenerate),
    showCancel: Boolean(isProcessing),
    showDelete: Boolean(isCompleted || isFailed)
  }), [isCompleted, isFailed, isProcessing, onRegenerate, onCancel, onDelete, onDownload]);

  return (
    <div className="flex flex-col gap-2 mt-0 w-auto shrink-0 justify-end">
      {showDownload && (
        <ActionButton onClick={onDownload} title="Download audio" icon={Download} className="text-primary/80" />
      )}
      {showRegenerate && (
        <ActionButton onClick={onRegenerate} title="Regenerate" icon={RefreshCw} className="text-base-content/60" />
      )}
      {showCancel && (
        <ActionButton onClick={onCancel} title="Cancel generation" icon={X} className="text-warning" />
      )}
      {showDelete && (
        <ActionButton onClick={onDelete} title="Delete generation" icon={Trash2} className="text-error" />
      )}
    </div>
  );
});
