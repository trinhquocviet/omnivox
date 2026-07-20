import { Download, BrushCleaning, Loader2, X, RefreshCw, Trash2 } from 'lucide-react';
import { ModelConfig, ModelStatus } from '@/types/models';
import { confirm } from '@tauri-apps/plugin-dialog';
import {
  useDownloadModel,
  useCancelDownload,
  useDeleteModel,
  useCheckUpdate,
  useDeleteDbModel
} from '@/hooks/useModels';

export function ModelActionButtons({ model }: { model: ModelConfig }) {
  const downloadModel = useDownloadModel();
  const cancelDownload = useCancelDownload();
  const deleteModel = useDeleteModel();
  const deleteDbModel = useDeleteDbModel();
  const checkUpdate = useCheckUpdate();

  const handleClear = async () => {
    const confirmed = await confirm(`Are you sure you want to clear the downloaded files for ${model.name}?`, {
      title: 'Clear Download',
      kind: 'warning',
    });
    if (confirmed) {
      deleteModel.mutate(model.id);
    }
  };

  const handleRemove = async () => {
    const confirmed = await confirm(`Are you sure you want to remove the model ${model.name}?`, {
      title: 'Remove Model',
      kind: 'warning',
    });
    if (confirmed) {
      deleteDbModel.mutate(model.id);
    }
  };

  const handleCancel = () => cancelDownload.mutate(model.id);
  const handleDownload = () => downloadModel.mutate(model.id);
  const handleCheckUpdate = () => checkUpdate.mutate(model.id);

  return (
    <div className="card-actions flex flex-col items-center justify-center gap-2 relative z-10 shrink-0">
      {model.status === ModelStatus.NOT_DOWNLOADED && (
        <div className="tooltip tooltip-left" data-tip="Download">
          <button
            className="btn btn-circle btn-sm btn-primary btn-soft"
            onClick={handleDownload}
            disabled={downloadModel.isPending}
            aria-label="Download"
          >
            {downloadModel.isPending ? <Loader2 className="w-4 animate-spin" /> : <Download className="w-4" />}
          </button>
        </div>
      )}

      {model.status === ModelStatus.DOWNLOADING && (
        <div className="tooltip tooltip-left" data-tip="Cancel Download">
          <button
            className="btn btn-circle btn-sm btn-error btn-soft"
            onClick={handleCancel}
            disabled={cancelDownload.isPending}
            aria-label="Cancel Download"
          >
            {cancelDownload.isPending ? <Loader2 className="w-4 animate-spin" /> : <X className="w-4" />}
          </button>
        </div>
      )}

      {model.status === ModelStatus.DOWNLOADED && (
        <>
          <div className="tooltip tooltip-left" data-tip="Check Updates">
            <button
              className="btn btn-circle btn-sm btn-secondary btn-soft transition-colors"
              onClick={handleCheckUpdate}
              disabled={checkUpdate.isPending}
              aria-label="Check Updates"
            >
              {checkUpdate.isPending ? <Loader2 className="w-4 animate-spin" /> : <RefreshCw className="w-4" />}
            </button>
          </div>
          <div className="tooltip tooltip-left" data-tip="Clear Download">
            <button
              className="btn btn-circle btn-sm btn-error btn-soft transition-colors"
              onClick={handleClear}
              disabled={deleteModel.isPending}
              aria-label="Clear Download"
            >
              {deleteModel.isPending ? <Loader2 className="w-4 animate-spin" /> : <BrushCleaning className="w-4" />}
            </button>
          </div>
        </>
      )}

      {model.isCustom && model.status !== 'downloaded' && (
        <div className="tooltip tooltip-left" data-tip="Remove Model">
          <button
            className="btn btn-circle btn-sm btn-error btn-soft transition-colors"
            onClick={handleRemove}
            disabled={deleteDbModel.isPending}
            aria-label="Remove Model"
          >
            {deleteDbModel.isPending ? <Loader2 className="w-4 animate-spin" /> : <Trash2 className="w-4" />}
          </button>
        </div>
      )}
    </div>
  );
}
