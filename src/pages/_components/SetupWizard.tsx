import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Bot, AlertCircle, CheckCircle, Download, Loader2 } from 'lucide-react';
import { tauriEvents, tauriCommands } from '@/config/tauri';

export const SETUP_STEPS = {
  PROMPT: 'prompt',
  DOWNLOADING: 'downloading',
  EXTRACTING: 'extracting',
  ERROR: 'error',
  SUCCESS: 'success',
} as const;

export type SetupStep = typeof SETUP_STEPS[keyof typeof SETUP_STEPS];

export function useSetupWizard() {
  const [step, setStep] = useState<SetupStep>(SETUP_STEPS.PROMPT);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let unlisten: () => void;

    const setupListener = async () => {
      unlisten = await listen<number | string>(tauriEvents.downloadServerProgress, (event) => {
        if (typeof event.payload === 'number') {
          setProgress(event.payload);
        } else if (event.payload === 'extracting') {
          setStep(SETUP_STEPS.EXTRACTING);
        }
      });
    };

    setupListener();
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  const handleApprove = async () => {
    setStep(SETUP_STEPS.DOWNLOADING);
    setProgress(0);
    setErrorMsg('');

    try {
      await invoke(tauriCommands.downloadServer);
      await invoke(tauriCommands.initDbIfMissing); // Usually a no-op but ensures completion

      setStep(SETUP_STEPS.SUCCESS);
      setTimeout(async () => {
        // App needs to restart to re-run setup_app properly
        await invoke(tauriCommands.restartApp);
      }, 1500);

    } catch (err: any) {
      setErrorMsg(err.toString());
      setStep(SETUP_STEPS.ERROR);
    }
  };

  const handleCancel = async () => {
    await getCurrentWindow().close();
  };

  return { step, progress, errorMsg, handleApprove, handleCancel };
}

interface SetupWizardProps {
  onComplete: () => void;
  mockStep?: SetupStep;
}

export function SetupWizard({ onComplete, mockStep }: SetupWizardProps) {
  const { step, progress, errorMsg, handleApprove, handleCancel } = useSetupWizard();

  const currentStep = mockStep || step;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-8 bg-background">
      <div className="w-full max-w-md bg-surface p-8 rounded-2xl shadow-xl flex flex-col items-center text-center space-y-6">
        {currentStep === SETUP_STEPS.PROMPT && renderPrompt(handleCancel, handleApprove)}
        {currentStep === SETUP_STEPS.DOWNLOADING && renderDownloading(progress)}
        {currentStep === SETUP_STEPS.EXTRACTING && renderExtracting()}
        {currentStep === SETUP_STEPS.ERROR && renderError(errorMsg, handleCancel, handleApprove)}
        {currentStep === SETUP_STEPS.SUCCESS && renderSuccess()}
      </div>
    </div>
  );
}

const renderPrompt = (handleCancel: () => void, handleApprove: () => void) => (
  <>
    <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center">
      <Bot size={32} />
    </div>
    <div className="flex flex-col space-y-3 text-on-surface-variant opacity-90">
      <p>OmniVox requires the OmniVoice server.</p>
      <p>Click <span className="text-primary font-bold">Next</span> to download the omnivoice-server (~300MB) and set up your database.</p>
    </div>
    <div className="flex justify-center w-full gap-2 border-outline">
      <button className="btn btn-default btn-ghost rounded-full w-30" onClick={handleCancel}>
        Cancel
      </button>
      <button className="btn rounded-full btn-primary w-30" onClick={handleApprove}>
        Next
      </button>
    </div>
  </>
);

const renderDownloading = (progress: number) => (
  <>
    <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center">
      <Download size={32} />
    </div>

    <p className="text-on-surface-variant opacity-80 mb-4">Please wait while we fetch the necessary files.</p>
    <progress className="progress progress-info w-full" value={progress} max="100"></progress>
    <span className="text-sm font-medium mt-2">{progress.toFixed(0)}%</span>
  </>
);

const renderExtracting = () => (
  <>
    <div className="w-16 h-16 bg-warning/10 text-warning rounded-full flex items-center justify-center mb-2">
      <Loader2 size={32} className="animate-spin" />
    </div>
    <h2 className="text-xl font-bold text-on-surface">Extracting Server...</h2>
    <p className="text-on-surface-variant opacity-80 mb-4">This might take a moment.</p>
    <progress className="progress progress-warning w-full"></progress>
  </>
);

const renderError = (errorMsg: string, handleCancel: () => void, handleApprove: () => void) => (
  <>
    <div className="w-16 h-16 bg-error/10 text-error rounded-full flex items-center justify-center mb-2">
      <AlertCircle size={32} />
    </div>
    <h2 className="text-xl font-bold text-error">Setup Failed</h2>
    <p className="text-on-surface-variant text-sm overflow-auto max-h-32 w-full text-left bg-surface-variant p-3 rounded">{errorMsg}</p>
    <div className="flex justify-center w-full gap-4 border-outline">
      <button className="btn btn-default rounded-full w-30" onClick={handleCancel}>
        Exit
      </button>
      <button className="btn rounded-full btn-primary w-30" onClick={handleApprove}>
        Retry
      </button>
    </div>
  </>
);

const renderSuccess = () => (
  <>
    <div className="w-16 h-16 bg-success/10 text-success rounded-full flex items-center justify-center mb-2">
      <CheckCircle size={32} />
    </div>
    <h2 className="text-xl font-bold text-success">Setup Complete!</h2>
    <p className="text-on-surface-variant opacity-80">Restarting OmniVox...</p>
  </>
);
