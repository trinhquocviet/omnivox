import { useCallback } from 'react';
import { ask } from '@tauri-apps/plugin-dialog';
import { openUrl } from '@tauri-apps/plugin-opener';
import toast from 'react-hot-toast/headless';

export function useMicrophonePermission() {
  const handleMicrophoneDenied = useCallback(async () => {
    const yes = await ask('Microphone access denied. Would you like to open System Preferences to allow access?', {
      title: 'Microphone Permission Required',
      kind: 'warning',
    });
    if (yes) {
      try {
        await openUrl('x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone');
      } catch (e) {
        console.error('Failed to open settings', e);
        toast.error('Could not open System Settings automatically.');
      }
    }
  }, []);

  const requestMicrophone = useCallback(async (): Promise<MediaStream | null> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      return stream;
    } catch (err: any) {
      console.error('Error accessing microphone', err);
      if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
        await handleMicrophoneDenied();
      } else if (err.name === 'NotReadableError' || (err.message && err.message.toLowerCase().includes('sandbox'))) {
        await ask('Microphone is blocked by the macOS sandbox. This is a known OS issue. Please RESTART YOUR MAC to resolve this.', {
          title: 'System Restart Required',
          kind: 'error',
        });
      } else {
        toast.error('Could not access microphone. Please check your hardware.');
      }
      return null;
    }
  }, [handleMicrophoneDenied]);

  return { requestMicrophone, handleMicrophoneDenied };
}
