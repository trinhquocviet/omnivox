import { rpc } from '@/lib/rpc';
import { tauriCommands } from '@/config/tauri';

export const trackAction = (action: string) => {
  // Fire and forget
  rpc(tauriCommands.trackAction, { action }).catch(() => {
    // silently fail if backend is unreachable
  });
};
