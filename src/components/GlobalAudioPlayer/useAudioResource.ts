import { useState, useEffect } from 'react';
import { convertFileSrc } from '@tauri-apps/api/core';

export function useAudioResource(audioUrl: string | null) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    
    // Clear the resolved URL immediately when the source URL changes.
    // This stops the player from playing the old track while processing the new one.
    setResolvedUrl(null);

    const loadAudio = async () => {
      if (!audioUrl) {
        setResolvedUrl(null);
        return;
      }

      // If it's already a web-compatible URL, use it directly
      if (audioUrl.startsWith('http') || audioUrl.startsWith('data:') || audioUrl.startsWith('blob:') || audioUrl.startsWith('asset:')) {
        setResolvedUrl(audioUrl);
      } else {
        try {
          // Use Tauri's asset protocol to stream the file, avoiding main thread blocking
          // caused by parsing huge JSON arrays of bytes via IPC.
          const assetUrl = convertFileSrc(audioUrl);
          if (!isMounted) return;
          setResolvedUrl(assetUrl);
        } catch (err) {
          console.error("Failed to read audio file via asset protocol:", err);
        }
      }
    };

    loadAudio();

    return () => {
      isMounted = false;
    };
  }, [audioUrl]);

  return resolvedUrl;
}
