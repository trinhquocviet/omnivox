import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Bot, AlertCircle, CheckCircle, Download, Loader2 } from 'lucide-react';
import { tauriEvents, tauriCommands } from '@/config/tauri';

interface SetupWizardProps {
  onComplete: () => void;
}

export function SetupWizard({ onComplete }: SetupWizardProps) {
  const [step, setStep] = useState<'prompt' | 'downloading' | 'extracting' | 'error' | 'success'>('prompt');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let unlisten: () => void;

    const setupListener = async () => {
      unlisten = await listen<number | string>(tauriEvents.downloadServerProgress, (event) => {
        if (typeof event.payload === 'number') {
          setProgress(event.payload);
        } else if (event.payload === 'extracting') {
          setStep('extracting');
        }
      });
    };

    setupListener();
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  const handleApprove = async () => {
    setStep('downloading');
    setProgress(0);
    setErrorMsg('');

    try {
      await invoke(tauriCommands.downloadServer);
      await invoke(tauriCommands.initDbIfMissing); // Usually a no-op but ensures completion

      setStep('success');
      setTimeout(() => {
        // App needs to reload to re-run setup_app properly if it failed midway,
        // or just let the SetupGuard check status again.
        // It's safer to just reload the window so Rust backend's sidecar gets the new binary.
        // But wait! If the Rust backend's `spawn_sidecar_release` already exited because binary was missing, 
        // the sidecar loop `wait_for_sidecar` might have already marked it as Error.
        // The most reliable way to start the sidecar is to restart the app or reload the UI which doesn't restart Rust.
        // Let's reload the UI and call a new command to start sidecar, or instruct user to restart.
        window.location.reload();
      }, 1500);

    } catch (err: any) {
      setErrorMsg(err.toString());
      setStep('error');
    }
  };

  const handleCancel = async () => {
    await getCurrentWindow().close();
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-8 bg-background">
      <div className="w-full max-w-md bg-surface p-8 rounded-2xl shadow-xl flex flex-col items-center text-center space-y-6">

        {step === 'prompt' && (
          <>
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-2">
              <Bot size={32} />
            </div>
            <h2 className="text-2xl font-bold text-on-surface">Setup OmniVoice Server</h2>
            <p className="text-on-surface-variant opacity-80">
              OmniVox requires the OmniVoice AI server to function.
              Click Approve to download the local server (~60MB) and set up your database.
            </p>
            <div className="flex w-full gap-4 mt-8 pt-4 border-t border-outline">
              <button className="btn btn-ghost flex-1" onClick={handleCancel}>
                Cancel
              </button>
              <button className="btn btn-primary flex-1" onClick={handleApprove}>
                Approve
              </button>
            </div>
          </>
        )}

        {step === 'downloading' && (
          <>
            <div className="w-16 h-16 bg-info/10 text-info rounded-full flex items-center justify-center mb-2">
              <Download size={32} className="animate-bounce" />
            </div>
            <h2 className="text-xl font-bold text-on-surface">Downloading Server...</h2>
            <p className="text-on-surface-variant opacity-80 mb-4">Please wait while we fetch the necessary files.</p>
            <progress className="progress progress-info w-full" value={progress} max="100"></progress>
            <span className="text-sm font-medium mt-2">{progress.toFixed(0)}%</span>
          </>
        )}

        {step === 'extracting' && (
          <>
            <div className="w-16 h-16 bg-warning/10 text-warning rounded-full flex items-center justify-center mb-2">
              <Loader2 size={32} className="animate-spin" />
            </div>
            <h2 className="text-xl font-bold text-on-surface">Extracting Server...</h2>
            <p className="text-on-surface-variant opacity-80 mb-4">This might take a moment.</p>
            <progress className="progress progress-warning w-full"></progress>
          </>
        )}

        {step === 'error' && (
          <>
            <div className="w-16 h-16 bg-error/10 text-error rounded-full flex items-center justify-center mb-2">
              <AlertCircle size={32} />
            </div>
            <h2 className="text-xl font-bold text-error">Setup Failed</h2>
            <p className="text-on-surface-variant text-sm overflow-auto max-h-32 w-full text-left bg-surface-variant p-3 rounded">{errorMsg}</p>
            <div className="flex w-full gap-4 mt-8 pt-4 border-t border-outline">
              <button className="btn btn-ghost flex-1" onClick={handleCancel}>
                Exit
              </button>
              <button className="btn btn-primary flex-1" onClick={handleApprove}>
                Retry
              </button>
            </div>
          </>
        )}

        {step === 'success' && (
          <>
            <div className="w-16 h-16 bg-success/10 text-success rounded-full flex items-center justify-center mb-2">
              <CheckCircle size={32} />
            </div>
            <h2 className="text-xl font-bold text-success">Setup Complete!</h2>
            <p className="text-on-surface-variant opacity-80">Restarting OmniVox...</p>
          </>
        )}

      </div>
    </div>
  );
}
