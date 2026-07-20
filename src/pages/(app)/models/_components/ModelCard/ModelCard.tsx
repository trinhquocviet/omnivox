import { HardDrive, ExternalLink } from 'lucide-react';
import { clsx } from 'clsx';
import { ModelConfig, ModelStatus } from '@/types/models';
import { openUrl, openPath } from '@tauri-apps/plugin-opener';
import { ModelStatusBadges } from './ModelStatusBadges';
import { ModelActionButtons } from './ModelActionButtons';

export function ModelCard({ model }: { model: ModelConfig }) {
  const handleOpenProject = () => openUrl(model.projectUrl).catch(console.error);
  const handleOpenLocalPath = () => {
    if (model.downloadPath) {
      openPath(model.downloadPath).catch(console.error);
    }
  };

  return (
    <div className={clsx(
      "card card-border bg-base-100 transition-shadow relative group",
      model.status === ModelStatus.NOT_DOWNLOADED && "opacity-80"
    )}>
      <div className="card-body flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex flex-col gap-2 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="card-title text-xl tracking-tight m-0">{model.name}</h3>
            <ModelStatusBadges model={model} />
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-1">
            {model.features.map((feature) => (
              <span key={feature.id} className="badge badge-ghost badge-sm font-medium">
                {feature.label}
              </span>
            ))}
            <span className="badge badge-ghost badge-sm font-medium gap-1.5">
              <HardDrive className="w-3.5 h-3.5" />
              {model.size}
            </span>
          </div>

          <p className="text-sm text-base-content/70 line-clamp-2">
            {model.introduction}
          </p>

          <div className="flex items-center gap-4 mt-1">
            <button
              onClick={handleOpenProject}
              className="text-primary hover:text-primary-focus hover:underline text-sm font-medium inline-flex items-center gap-1 w-fit"
            >
              Project Page
              <ExternalLink className="w-3.5 h-3.5" />
            </button>

            {model.status === ModelStatus.DOWNLOADED && model.downloadPath && (
              <div
                className="text-xs font-mono text-base-content/40 hover:text-base-content/70 cursor-pointer"
                onClick={handleOpenLocalPath}
                title="Click to open folder"
              >
                {model.downloadPath}
              </div>
            )}
          </div>
        </div>

        <ModelActionButtons model={model} />
      </div>
    </div>
  );
}
