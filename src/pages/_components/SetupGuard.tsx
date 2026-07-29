import React from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useQuery } from '@tanstack/react-query';
import { SetupWizard } from './SetupWizard';
import { tauriCommands } from '@/config/tauri';

export interface SystemStatus {
  db_ready: boolean;
  server_ready: boolean;
}

export function SetupGuard({ children }: { children: React.ReactNode }) {
  const { data: status, error, refetch, isLoading } = useQuery({
    queryKey: ['systemStatus'],
    queryFn: async () => {
      const result = await invoke<SystemStatus>(tauriCommands.checkSystemStatus);
      return result;
    },
    staleTime: Infinity,
  });

  if (error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center bg-background text-error">
        <h2 className="text-xl font-bold mb-4">Startup Error</h2>
        <p className="opacity-80">{error instanceof Error ? error.message : String(error)}</p>
        <button className="btn btn-primary mt-6" onClick={() => refetch()}>Retry</button>
      </div>
    );
  }

  if (isLoading || !status) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (!status.db_ready || !status.server_ready) {
    return <SetupWizard />;
  }

  return <>{children}</>;
}
