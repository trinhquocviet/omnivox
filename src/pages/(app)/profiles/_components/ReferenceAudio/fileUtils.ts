export const VALID_WAV_MIMES = ['audio/wav', 'audio/x-wav', 'audio/wave'];

export function isValidWavFile(file: File): boolean {
  const mimeOk = VALID_WAV_MIMES.includes(file.type);
  const extOk = file.name.toLowerCase().endsWith('.wav');
  return mimeOk || extOk;
}

export async function pickNativeWavFile(): Promise<File | null> {
  // @ts-expect-error - __TAURI_INTERNALS__ is injected by Tauri at runtime
  if (!window.__TAURI_INTERNALS__) return null;

  try {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const { readFile } = await import('@tauri-apps/plugin-fs');
    const { basename } = await import('@tauri-apps/api/path');

    const selectedPath = await open({
      multiple: false,
      filters: [{
        name: 'WAV Audio',
        extensions: ['wav']
      }]
    });

    if (selectedPath && typeof selectedPath === 'string') {
      const fileData = await readFile(selectedPath);
      const fileName = await basename(selectedPath);
      
      return new File([fileData], fileName, { type: 'audio/wav' });
    }
  } catch (err) {
    console.error('Failed to open Tauri dialog or read file:', err);
  }
  return null;
}
