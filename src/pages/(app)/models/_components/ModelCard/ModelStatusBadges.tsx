import { ModelConfig, ModelStatus } from '@/types/models';

export function ModelStatusBadges({ model }: { model: ModelConfig }) {
  return (
    <>
      {model.hasUpdate && (
        <span className="badge badge-soft badge-accent badge-sm font-semibold gap-1.5">
          Update Available
        </span>
      )}
      {model.status === ModelStatus.DOWNLOADING && (
        <span className="badge badge-soft badge-primary badge-sm font-semibold gap-1.5">
          <span className="animate-spin w-3 h-3 border-2 border-primary border-t-transparent rounded-full" />
          Downloading... {Math.round(model.downloadProgress || 0)}%
        </span>
      )}
    </>
  );
}
