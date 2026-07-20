import { confirm } from '@tauri-apps/plugin-dialog';

/** Confirm before executing a destructive action */
export async function confirmAction(message: string, action: () => void | Promise<void>) {
  const confirmed = await confirm(message);
  if (confirmed) await action();
}
