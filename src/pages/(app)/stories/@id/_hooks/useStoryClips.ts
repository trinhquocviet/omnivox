import { useState, useEffect, useRef } from 'react';
import { UseQueryResult } from '@tanstack/react-query';
import { tauriCommands } from '@/config/tauri';
import { rpc } from '@/lib/rpc';
import { getAudioDurationMs } from '@/commands/audio';
import { AudioSynthesisResponse } from '@/types/synthesis';
import { useAudioEditorStore } from '../_components/AudioEditor/store';
import { TimelineClip } from '../_components/AudioEditor/types';
import { StoryDetailResponse, StoryClipResponse } from '@/types/stories';

export function useStoryClips(
  storyId: string,
  storyQuery: UseQueryResult<StoryDetailResponse, Error>,
  history: AudioSynthesisResponse[]
) {
  const durationCache = useRef<Record<string, number>>({});
  const loadedStoryIdRef = useRef<string | null>(null);
  const [durationsLoaded, setDurationsLoaded] = useState(false);
  const [fetchedGenerations, setFetchedGenerations] = useState<Record<string, AudioSynthesisResponse>>({});

  // Pre-load audio durations and fetch missing generations
  useEffect(() => {
    if (storyQuery.data?.clips) {
      const fetchMissingAndDurations = async () => {
        const genPromises: Promise<void>[] = [];
        let needsGenUpdate = false;
        const newFetchedGenerations = { ...fetchedGenerations };

        // 1. Fetch missing generations that aren't in the paginated history
        for (const c of storyQuery.data.clips) {
          const genId = c.audioSynthesisId;
          const isInHistory = history?.some((h) => h.id === genId);

          if (!isInHistory && !newFetchedGenerations[genId]) {
            genPromises.push(
              rpc(tauriCommands.getAudioSynthesisById, { id: genId })
                .then(res => {
                  if (res.data) {
                    newFetchedGenerations[genId] = res.data;
                    needsGenUpdate = true;
                  }
                })
                .catch(err => {
                  console.error("Failed to fetch missing generation:", err);
                })
            );
          }
        }

        if (genPromises.length > 0) {
          await Promise.allSettled(genPromises);
          if (needsGenUpdate) {
            setFetchedGenerations(newFetchedGenerations);
          }
        }

        // 2. Fetch missing durations for all items
        const allItems = [
          ...(history || []),
          ...Object.values(newFetchedGenerations)
        ];

        const durationPromises: Promise<void>[] = [];
        let missingDurationCount = 0;

        allItems.forEach((item: AudioSynthesisResponse) => {
          // Security: Validate outputPath exists and is a valid string
          if (!item.generation.durationMs && typeof item.outputPath === 'string' && item.outputPath.trim().length > 0 && !durationCache.current[item.id]) {
            missingDurationCount++;
            durationPromises.push(
              getAudioDurationMs(item.outputPath)
                .then(durationMs => {
                  durationCache.current[item.id] = durationMs;
                })
                .catch(err => {
                  console.error("Failed to pre-load duration:", err);
                })
            );
          }
        });

        if (missingDurationCount === 0) {
          setDurationsLoaded(true);
        } else {
          await Promise.allSettled(durationPromises);
          setDurationsLoaded(true);
        }
      };

      fetchMissingAndDurations();
    }
  }, [storyQuery.data, history]);

  // Load story details if needed
  useEffect(() => {
    if (storyQuery.data && history && durationsLoaded) {
      if (loadedStoryIdRef.current !== storyId) {
        useAudioEditorStore.getState().reset();
        loadedStoryIdRef.current = storyId;

        const historyItems = new Map<string, AudioSynthesisResponse>([
          ...history.map((i): [string, AudioSynthesisResponse] => [i.id, i]),
          ...Object.entries(fetchedGenerations)
        ]);

        let currentTime = 0;

        const initialClips: TimelineClip[] = storyQuery.data.clips
          .sort((a: StoryClipResponse, b: StoryClipResponse) => a.position - b.position)
          .map((c: StoryClipResponse) => {
            const item = historyItems.get(c.audioSynthesisId);
            currentTime += (c.gapMs / 1000);

            const duration = ((item?.generation.durationMs || durationCache.current[c.audioSynthesisId] || 3000) / 1000);
            const trimStart = (c.trimStartMs || 0) / 1000;
            const trimEnd = (c.trimEndMs || 0) / 1000;

            // Prevent negative durations which cause UI rendering to disappear
            const actualDuration = Math.max(0.1, duration - trimStart - trimEnd);

            const clip: TimelineClip = {
              id: c.id,
              resourceId: `storyclip_${c.id}`,
              audioSynthesisId: c.audioSynthesisId,
              name: item ? (item.text.length > 20 ? item.text.slice(0, 20) + '...' : item.text) : 'Unknown Audio',
              url: item?.outputPath || '',
              startTime: currentTime,
              endTime: currentTime + actualDuration,
              trimStart: trimStart,
              trimEnd: trimEnd,
              sourceDuration: duration,
            };

            currentTime = clip.endTime;
            return clip;
          });

        useAudioEditorStore.getState().setClips(initialClips);
      }
    }
  }, [storyQuery.data, history, storyId, durationsLoaded, fetchedGenerations]);

  return {
    durationsLoaded,
    durationCache,
  };
}
