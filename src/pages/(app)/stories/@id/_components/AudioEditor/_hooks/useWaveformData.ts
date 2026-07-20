// hooks/useWaveformData.ts
import { useState, useEffect, useRef } from 'react';
import { loadPeaksCached } from '../_utils';

interface WaveformState {
  peaks: number[];
  loading: boolean;
  error: string | null;
}

export function useWaveformData(clipId: string, url: string, arrayBuffer?: ArrayBuffer): WaveformState {
  const [state, setState] = useState<WaveformState>({ peaks: [], loading: false, error: null });
  const abortRef = useRef(false);

  useEffect(() => {
    if (!url) return;
    abortRef.current = false;

    setState({ peaks: [], loading: true, error: null });

    const loadAndProcess = async () => {
      try {
        const peaks = await loadPeaksCached(url, arrayBuffer);
        if (abortRef.current) return;
        setState({ peaks, loading: false, error: null });
      } catch (err) {
        if (!abortRef.current) {
          console.error("Waveform processing error:", err);
          setState({
            peaks: [],
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load audio waveform',
          });
        }
      }
    };

    loadAndProcess();

    return () => {
      abortRef.current = true;
    };
  }, [clipId, url, arrayBuffer]);

  return state;
}
