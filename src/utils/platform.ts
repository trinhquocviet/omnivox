import { type } from '@tauri-apps/plugin-os';

/**
 * Utility to detect if the current operating system is macOS
 */
export async function isMacOS(): Promise<boolean> {
  try {
    const osType = await type();
    // Tauri v2 plugin-os type() returns "macos"
    return osType === 'macos';
  } catch (e) {
    console.error('Failed to detect OS type:', e);
    return false;
  }
}
