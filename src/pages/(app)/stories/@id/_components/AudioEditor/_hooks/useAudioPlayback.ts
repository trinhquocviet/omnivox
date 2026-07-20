// hooks/useAudioPlayback.ts
import { useRef, useCallback, useEffect } from 'react';
import { useAudioEditorStore } from '../store';
import { loadAudioBufferCached } from '../_utils';

export function useAudioPlayback() {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const startTimeRef = useRef(0);
  const seekOffsetRef = useRef(0);
  const rafRef = useRef(0);

  const { clips, currentTime, duration, setCurrentTime, setIsPlaying } = useAudioEditorStore();

  useEffect(() => {
    const unsub = useAudioEditorStore.subscribe((state, prevState) => {
      if (prevState.isPlaying && !state.isPlaying) {
        audioCtxRef.current?.suspend();
        cancelAnimationFrame(rafRef.current);
      }
    });
    return () => {
      unsub();
      cancelAnimationFrame(rafRef.current);
      sourcesRef.current.forEach(s => {
        try { s.stop(); } catch (_) {}
      });
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const stopAll = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    sourcesRef.current.forEach(s => {
      try { s.stop(); } catch (_) {}
    });
    sourcesRef.current = [];
  }, []);

  const play = useCallback(async () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    const ctx = audioCtxRef.current;
    await ctx.resume();

    stopAll();

    const seekTime = useAudioEditorStore.getState().currentTime;
    seekOffsetRef.current = seekTime;
    startTimeRef.current = ctx.currentTime;

    // Schedule clips that overlap or come after current time
    for (const clip of clips) {
      if (clip.endTime <= seekTime) continue;

      try {
        const decoded = await loadAudioBufferCached(clip.url, clip.arrayBuffer);
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);

        // How many seconds into the clip to start playback (trim offset + seek offset)
        const clipOffset = Math.max(0, seekTime - clip.startTime);
        // When in the audio context timeline to start this clip
        const when = ctx.currentTime + Math.max(0, clip.startTime - seekTime);
        // Duration of this clip from the play point
        const playDuration = clip.endTime - Math.max(clip.startTime, seekTime);

        source.start(when, clip.trimStart + clipOffset, playDuration);
        sourcesRef.current.push(source);
      } catch (err) {
        console.warn(`Failed to schedule clip ${clip.name}:`, err);
      }
    }

    setIsPlaying(true);

    const tick = () => {
      const state = useAudioEditorStore.getState();
      if (!state.isPlaying) return;

      const elapsed = (audioCtxRef.current?.currentTime ?? 0) - startTimeRef.current;
      const t = Math.min(seekOffsetRef.current + elapsed, state.duration);
      setCurrentTime(t);

      if (t >= state.duration) {
        setIsPlaying(false);
        setCurrentTime(0);
        stopAll();
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [clips, stopAll, setCurrentTime, setIsPlaying]);

  const pause = useCallback(() => {
    audioCtxRef.current?.suspend();
    cancelAnimationFrame(rafRef.current);
    setIsPlaying(false);
  }, [setIsPlaying]);

  const seekToClip = useCallback(async (direction: 'next' | 'prev') => {
    const state = useAudioEditorStore.getState();
    const { clips: currentClips, currentTime: ct } = state;
    const sorted = [...currentClips].sort((a, b) => a.startTime - b.startTime);

    let target: number;

    if (direction === 'next') {
      const next = sorted.find(c => c.startTime > ct + 0.1);
      target = next ? next.startTime : ct;
    } else {
      // If we are more than 1.5s into a clip, jump to its start.
      // Otherwise, jump to the previous clip's start.
      const prev = [...sorted].reverse().find(c => c.startTime < ct - 1.5);
      target = prev ? prev.startTime : 0;
    }

    state.setCurrentTime(target);

    if (state.isPlaying) {
      await play();
    }
  }, [play]);

  return { play, pause, seekToClip };
}
