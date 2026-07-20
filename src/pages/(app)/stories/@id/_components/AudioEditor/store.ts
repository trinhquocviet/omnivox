// stores/audioEditorStore.ts
import { create } from 'zustand';
import type { AudioEditorState, AudioResource, TimelineClip, ClipEditPosition } from './types';

// Zoom ladder: 17 zoom out steps, default 1x (60px/s), 3 zoom in steps
export const ZOOM_STEPS = [
  9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57,
  60,
  90, 120, 150
] as const;
export const ZOOM_LABELS = [
  '0.15x', '0.2x', '0.25x', '0.3x', '0.35x', '0.4x', '0.45x', '0.5x', '0.55x', '0.6x', '0.65x', '0.7x', '0.75x', '0.8x', '0.85x', '0.9x', '0.95x',
  '1x',
  '1.5x', '2x', '2.5x'
] as const;
export const DEFAULT_ZOOM_IDX = 17; // 60 px/s

function nanoid(): string {
  return Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
}

function computeDuration(clips: TimelineClip[]): number {
  if (clips.length === 0) return 0;
  return Math.max(...clips.map(c => c.endTime));
}

export const useAudioEditorStore = create<AudioEditorState>((set, get) => ({
  clips: [],
  selectedClipId: null,
  editToolbarClipId: null,
  editToolbarPosition: null,
  currentTime: 0,
  isPlaying: false,
  duration: 0,
  pixelsPerSecond: ZOOM_STEPS[DEFAULT_ZOOM_IDX],
  zoomIndex: DEFAULT_ZOOM_IDX,

  setClips: (clips: TimelineClip[]) => set({ clips, duration: computeDuration(clips) }),
  
  reset: () => set({
    clips: [],
    selectedClipId: null,
    editToolbarClipId: null,
    editToolbarPosition: null,
    currentTime: 0,
    isPlaying: false,
    duration: 0,
    zoomIndex: DEFAULT_ZOOM_IDX,
    pixelsPerSecond: ZOOM_STEPS[DEFAULT_ZOOM_IDX],
  }),

  addClip: (resource: AudioResource, startTime: number) => {
    set((state) => {
      const clip: TimelineClip = {
        id: nanoid(),
        isLocal: true,
        resourceId: resource.id,
        audioSynthesisId: resource.audioSynthesisId,
        name: resource.name,
        startTime,
        endTime: startTime + resource.duration,
        trimStart: 0,
        trimEnd: 0,
        sourceDuration: resource.duration,
        url: resource.url,
        arrayBuffer: resource.arrayBuffer,
      };
      const clips = [...state.clips, clip].sort((a, b) => a.startTime - b.startTime);
      return { clips, duration: computeDuration(clips) };
    });
  },

  removeClip: (id: string) => {
    set((state) => {
      const clips = state.clips.filter(c => c.id !== id);
      return {
        clips,
        duration: computeDuration(clips),
        editToolbarClipId: state.editToolbarClipId === id ? null : state.editToolbarClipId,
        editToolbarPosition: state.editToolbarClipId === id ? null : state.editToolbarPosition,
        selectedClipId: state.selectedClipId === id ? null : state.selectedClipId,
      };
    });
  },

  moveClip: (id: string, newStartTime: number) => {
    set((state) => {
      const clips = state.clips.map(c => {
        if (c.id !== id) return c;
        const clipDuration = c.endTime - c.startTime;
        return { ...c, startTime: Math.max(0, newStartTime), endTime: Math.max(0, newStartTime) + clipDuration };
      });
      return { clips, duration: computeDuration(clips) };
    });
  },

  resizeClipHead: (id: string, newTrimStart: number) => {
    set((state) => {
      const clips = state.clips.map(c => {
        if (c.id !== id) return c;
        const maxTrim = c.sourceDuration - c.trimEnd - 0.1;
        const clampedTrim = Math.max(0, Math.min(newTrimStart, maxTrim));
        const deltaStart = clampedTrim - c.trimStart;
        return {
          ...c,
          trimStart: clampedTrim,
          startTime: c.startTime + deltaStart,
        };
      });
      return { clips, duration: computeDuration(clips) };
    });
  },

  resizeClipTail: (id: string, newTrimEnd: number) => {
    set((state) => {
      const clips = state.clips.map(c => {
        if (c.id !== id) return c;
        const maxTrim = c.sourceDuration - c.trimStart - 0.1;
        const clampedTrim = Math.max(0, Math.min(newTrimEnd, maxTrim));
        const clipDuration = c.sourceDuration - c.trimStart - clampedTrim;
        return {
          ...c,
          trimEnd: clampedTrim,
          endTime: c.startTime + clipDuration,
        };
      });
      return { clips, duration: computeDuration(clips) };
    });
  },

  splitClip: (id: string, atTime: number) => {
    set((state) => {
      const clip = state.clips.find(c => c.id === id);
      if (!clip) return state;

      // No-op if too close to edge (< 50ms from start or end)
      if (atTime <= clip.startTime + 0.05 || atTime >= clip.endTime - 0.05) return state;

      const leftDuration = atTime - clip.startTime;
      const rightDuration = clip.endTime - atTime;

      const left: TimelineClip = {
        ...clip,
        id: nanoid(),
        isLocal: true,
        endTime: atTime,
        trimEnd: clip.sourceDuration - clip.trimStart - leftDuration,
      };

      const right: TimelineClip = {
        ...clip,
        id: nanoid(),
        isLocal: true,
        startTime: atTime,
        trimStart: clip.trimStart + leftDuration,
        trimEnd: clip.trimEnd,
        endTime: atTime + rightDuration,
      };

      const clips = state.clips
        .filter(c => c.id !== id)
        .concat([left, right])
        .sort((a, b) => a.startTime - b.startTime);

      return {
        clips,
        editToolbarClipId: null,
        editToolbarPosition: null,
      };
    });
  },

  copyClip: (id: string) => {
    set((state) => {
      const clip = state.clips.find(c => c.id === id);
      if (!clip) return state;
      const copy: TimelineClip = {
        ...clip,
        id: nanoid(),
        isLocal: true,
        name: clip.name + ' (copy)',
        startTime: clip.endTime,
        endTime: clip.endTime + (clip.endTime - clip.startTime),
      };
      const clips = [...state.clips, copy].sort((a, b) => a.startTime - b.startTime);
      return {
        clips,
        duration: computeDuration(clips),
        editToolbarClipId: null,
        editToolbarPosition: null,
      };
    });
  },

  setCurrentTime: (time: number) => {
    set((state) => ({ currentTime: Math.max(0, Math.min(time, state.duration || 999999)) }));
  },

  setIsPlaying: (v: boolean) => set({ isPlaying: v }),

  setSelectedClip: (id: string | null) => set({ selectedClipId: id }),

  setEditToolbarClip: (id: string | null, position?: ClipEditPosition | null) => {
    set({ editToolbarClipId: id, editToolbarPosition: position ?? null });
  },

  zoomIn: () => {
    set((state) => {
      const next = Math.min(state.zoomIndex + 1, ZOOM_STEPS.length - 1);
      return { zoomIndex: next, pixelsPerSecond: ZOOM_STEPS[next] as number };
    });
  },

  zoomOut: () => {
    set((state) => {
      const prev = Math.max(state.zoomIndex - 1, 0);
      return { zoomIndex: prev, pixelsPerSecond: ZOOM_STEPS[prev] as number };
    });
  },

  setZoomIndex: (index: number) => {
    set({
      zoomIndex: Math.max(0, Math.min(index, ZOOM_STEPS.length - 1)),
      pixelsPerSecond: ZOOM_STEPS[Math.max(0, Math.min(index, ZOOM_STEPS.length - 1))] as number
    });
  },

  canZoomIn: () => get().zoomIndex < ZOOM_STEPS.length - 1,
  canZoomOut: () => get().zoomIndex > 0,
}));
