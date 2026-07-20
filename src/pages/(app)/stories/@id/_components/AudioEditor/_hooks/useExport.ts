// hooks/useExport.ts
import { useState, useCallback } from 'react';
import { useAudioEditorStore } from '../store';
import { encodeWav } from '../_utils';
import { loadAudioBufferCached } from '../_utils';
import { save } from '@tauri-apps/plugin-dialog';
import { downloadDir, join } from '@tauri-apps/api/path';
import { writeFile } from '@tauri-apps/plugin-fs';

export function useExport(storyName: string = 'story') {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportWav = useCallback(async () => {
    const { clips, duration } = useAudioEditorStore.getState();

    if (clips.length === 0) {
      setError('No clips on timeline to export.');
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const sampleRate = 44100;
      const numChannels = 2;
      const totalSamples = Math.ceil(duration * sampleRate);

      const offlineCtx = new OfflineAudioContext(numChannels, totalSamples, sampleRate);

      for (const clip of clips) {
        try {
          const decoded = await loadAudioBufferCached(clip.url, clip.arrayBuffer);
          const source = offlineCtx.createBufferSource();
          source.buffer = decoded;
          source.connect(offlineCtx.destination);

          // Schedule at clip's timeline position, with trim offsets
          source.start(clip.startTime, clip.trimStart, clip.endTime - clip.startTime);
        } catch (err) {
          console.warn(`Failed to decode clip "${clip.name}":`, err);
          throw new Error(`Failed to decode clip "${clip.name}"`);
        }
      }

      const renderedBuffer = await offlineCtx.startRendering();
      const wavBlob = encodeWav(renderedBuffer);

      // Trigger download using Tauri dialog
      let safeStoryName = storyName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      if (!safeStoryName) safeStoryName = 'story';
      
      const fileName = `${safeStoryName}_${Date.now()}.wav`;
      const downloads = await downloadDir();
      const defaultPath = await join(downloads, fileName);

      const filePath = await save({
        filters: [{ name: 'Audio', extensions: ['wav'] }],
        defaultPath
      });

      if (filePath) {
        const arrayBuffer = await wavBlob.arrayBuffer();
        await writeFile(filePath, new Uint8Array(arrayBuffer));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  }, []);

  return { exportWav, isExporting, error };
}
