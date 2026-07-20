import { useEffect, memo, useMemo } from 'react';
import { Server } from 'lucide-react';
import { useAppStatus, SidecarStatus, SIDECAR_STATUS, SidecarStatusValue } from '@/hooks/useAppStatus';

const isOmniVoice = (sidecar: SidecarStatus) =>
  sidecar.id === 'omnivoice' || sidecar.name.toLowerCase() === 'omnivoice';

function getOmniVoiceSidecar(sidecars: SidecarStatus[]): SidecarStatus {
  return sidecars.find(isOmniVoice) || {
    id: 'omnivoice',
    name: 'OmniVoice',
    status: SIDECAR_STATUS.STOPPED,
  };
}

const STATUS_MAP: Record<SidecarStatusValue, string> = {
  [SIDECAR_STATUS.STARTING]: 'bg-yellow-400',
  [SIDECAR_STATUS.STOPPED]: 'bg-gray-400',
  [SIDECAR_STATUS.ERROR]: 'status-error',
  [SIDECAR_STATUS.RUNNING]: 'status-success',
};

const ConnectionIndicator = memo(({ isConnected, status }: { isConnected: boolean; status: SidecarStatusValue }) => {
  const color = !isConnected ? STATUS_MAP[SIDECAR_STATUS.STOPPED] : STATUS_MAP[status];

  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-2 h-2 rounded-full ${color}`} />
    </div>
  );
});
ConnectionIndicator.displayName = 'ConnectionIndicator';

export const AppStatusWidget = memo(() => {
  const sidecars = useAppStatus((state) => state.sidecars);
  const isConnected = useAppStatus((state) => state.isConnected);
  const connect = useAppStatus((state) => state.connect);
  const disconnect = useAppStatus((state) => state.disconnect);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  const omnivoice = useMemo(() => getOmniVoiceSidecar(sidecars), [sidecars]);

  return (
    <div className="mt-auto mb-4 w-full px-4">
      <div className="w-full">
        <div className="bg-base-200/50 rounded-2xl p-2 text-xs shadow-inner flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Server className="w-3" />
            <span className="font-semibold text-base-content/80">OmniVoice</span>
          </div>

          <ConnectionIndicator
            isConnected={isConnected}
            status={omnivoice.status}
          />
        </div>
      </div>
    </div>
  );
});

AppStatusWidget.displayName = 'AppStatusWidget';
