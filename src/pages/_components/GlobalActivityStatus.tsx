import { useMemo, useState, useEffect } from 'react';
import clsx from 'clsx';
import { DownloadCloud, AudioWaveform, LucideIcon, Server } from 'lucide-react';
import { useAppStatus } from '@/hooks/useAppStatus';
import { isMacOS } from '@/utils/platform';
import { ModelConfig, ModelStatus } from '@/types/models';

interface StatusBadgeProps {
  icon: LucideIcon | null;
  text: string;
}

function StatusBadge({ icon: Icon, text }: StatusBadgeProps) {
  return (
    <div className="flex items-center text-primary px-1">
      {Icon && <Icon size={12} className="mr-1 animate-pulse" />}
      <span className="font-medium">{text}</span>
    </div>
  );
}

function getDownloadStatusText(downloadingModels: ModelConfig[]): string {
  if (downloadingModels.length === 1) {
    const model = downloadingModels[0];
    if (model) {
      const percentage = model.downloadProgress ? Math.round(model.downloadProgress * 100) : 0;
      return `${model.name} (${percentage}%)`;
    }
  }

  if (downloadingModels.length > 1) {
    const totalProgress = downloadingModels.reduce((acc, model) => acc + (model.downloadProgress ?? 0), 0);
    const averageProgress = Math.round((totalProgress / downloadingModels.length) * 100);
    return `${downloadingModels.length} models (${averageProgress}% overall)`;
  }

  return '';
}

export function GlobalActivityStatus() {
  const { audioQueueCount, models, sidecars } = useAppStatus();
  const [isMac, setIsMac] = useState(false);

  useEffect(() => { isMacOS().then(setIsMac) }, []);

  const activityList = useMemo<StatusBadgeProps[]>(() => {
    const list: StatusBadgeProps[] = [];

    const startingSidecars = sidecars.filter(s => s.status === 'starting');
    if (startingSidecars.length > 0) {
      list.push({
        icon: Server,
        text: 'Starting OmniVoice server',
      });
    }

    const downloadingModels = models.filter(model => model.status === ModelStatus.DOWNLOADING);
    if (downloadingModels.length > 0) {
      list.push({
        icon: DownloadCloud,
        text: getDownloadStatusText(downloadingModels),
      });
    }

    if (audioQueueCount > 0) {
      list.push({
        icon: AudioWaveform,
        text: `Generating ${audioQueueCount}`,
      });
    }

    return list;
  }, [audioQueueCount, models, sidecars]);

  if (activityList.length === 0) {
    return null;
  }

  return (
    <div className={clsx(
      "flex flex-row items-center text-xs divide-x",
      !isMac && "fixed w-full px-4 bottom-0 pb-2 justify-start z-50 pointer-events-none"
    )}>
      {activityList.map((activity, index) => (
        <StatusBadge key={index} icon={activity.icon} text={activity.text} />
      ))}
    </div>
  );
}
