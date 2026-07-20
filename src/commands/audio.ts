import { tauriCommands } from '@/config/tauri';
import { rpc } from '@/lib/rpc';

/**
 * Reads an audio file from the filesystem.
 * @param path Absolute path to the audio file
 * @returns A byte array representing the audio file
 */
export async function readAudioFile(path: string): Promise<number[]> {
  try {
    return await rpc(tauriCommands.readAudioFile, { path });
  } catch (error) {
    console.error('Failed to read audio file:', error);
    throw error;
  }
}

/**
 * Gets the duration of a WAV audio file in milliseconds.
 * @param path Absolute path to the WAV file
 * @returns Duration in milliseconds
 */
export async function getAudioDurationMs(path: string): Promise<number> {
  try {
    return await rpc(tauriCommands.getAudioDurationMs, { path });
  } catch (error) {
    console.error('Failed to get audio duration:', error);
    throw error;
  }
}
