import React, { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { SetupWizard } from './SetupWizard';
import { tauriCommands } from '@/config/tauri';

interface SystemStatus {
  db_ready: boolean;
  server_ready: boolean;
}

export function SetupGuard({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const result = await invoke<SystemStatus>(tauriCommands.checkSystemStatus);
      setStatus(result);
    } catch (err: any) {
      setError(err?.toString() || 'Failed to check system status');
    }
  };

  if (error) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center bg-background text-error">
        <h2 className="text-xl font-bold mb-4">Startup Error</h2>
        <p className="opacity-80">{error}</p>
        <button className="btn btn-primary mt-6" onClick={checkStatus}>Retry</button>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (!status.db_ready || !status.server_ready) {
    return <SetupWizard onComplete={() => checkStatus()} />;
  }

  return <>{children}</>;
}
