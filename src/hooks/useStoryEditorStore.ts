import { create } from 'zustand';
import { StoryClipResponse, StoryDetailResponse } from '@/types/stories';
import { DEFAULT_ZOOM_LEVEL, MIN_ZOOM, MAX_ZOOM } from '@/utils/timeline';

export type Track = {
  id: string;
  name: string;
};

export type TimelineClip = {
  id: string;             // unique timeline placement ID (maps to story_clips.id if saved)
  trackId: string;
  audioSynthesisId: string;   // maps to audio_synthesis.id
  label: string;          // display text (from generation text)
  startTimeMs: number;    // position on timeline (starts from 0 across all tracks)
  durationMs: number;     // full audio duration
  startOffsetMs: number;  // trim: skip this many ms from start
  endOffsetMs: number;    // trim: cut this many ms from end
  audioPath: string | null; // path to WAV file
  isSaved: boolean;       // whether this clip exists in backend
  isLocked: boolean;      // prevents drag/trim/delete
};

interface StoryEditorState {
  story: StoryDetailResponse | null;
  tracks: Track[];
  timelineClips: TimelineClip[];
  playback: {
    isPlaying: boolean;
    currentTimeMs: number;
    zoomLevel: number;
  };
  ui: {
    selectedClipId: string | null;
  };

  // Data actions
  loadStory: (story: StoryDetailResponse, historyMap: Record<string, any>) => void;

  // Track actions
  addTrack: () => void;
  removeTrack: (trackId: string) => void;

  // Clip actions
  addClipToTrack: (clip: Omit<TimelineClip, 'isSaved' | 'startOffsetMs' | 'endOffsetMs' | 'isLocked'>) => void;
  updateClipDuration: (clipId: string, durationMs: number) => void;
  moveClip: (payload: { clipId: string; trackId: string; startTimeMs: number }) => void;
  removeClip: (clipId: string) => void;
  trimClipStart: (clipId: string, newStartOffsetMs: number) => void;
  trimClipEnd: (clipId: string, newEndOffsetMs: number) => void;

  // UI/Playback actions
  selectClip: (clipId: string | null) => void;
  togglePlayback: () => void;
  stopPlayback: () => void;
  replayFromStart: () => void;
  seek: (timeMs: number) => void;
  setZoom: (level: number) => void;
  splitClipAtTime: (clipId: string, timeMs: number) => void;
  skipToPreviousClip: () => void;
  skipToNextClip: () => void;
  duplicateClip: (clipId: string) => void;
  toggleClipLock: (clipId: string) => void;
}

export const useStoryEditorStore = create<StoryEditorState>((set) => ({
  story: null,
  tracks: [
    { id: 't1', name: 'Track 1' },
  ],
  timelineClips: [],
  playback: {
    isPlaying: false,
    currentTimeMs: 0,
    zoomLevel: DEFAULT_ZOOM_LEVEL,
  },
  ui: {
    selectedClipId: null,
  },

  loadStory: (story: StoryDetailResponse, historyMap: Record<string, any>) => set((state) => {
    // Convert backend clips to TimelineClips
    // We only have one track by default, so we put them all there, staggered by position/gapMs
    let currentTime = 0;
    const timelineClips: TimelineClip[] = story.clips.map((c: StoryClipResponse) => {
      const historyItem = historyMap[c.audioSynthesisId];
      const durationMs = historyItem?.generation.durationMs || 5000; // fallback 5s
      const label = historyItem?.text || 'Unknown Voice';
      const audioPath = historyItem?.outputPath || null;

      const clipStartTime = currentTime + c.gapMs;
      const tClip: TimelineClip = {
        id: c.id,
        trackId: 't1', // everything on track 1 for now
        audioSynthesisId: c.audioSynthesisId,
        label,
        startTimeMs: clipStartTime,
        durationMs,
        startOffsetMs: 0,
        endOffsetMs: 0,
        audioPath,
        isSaved: true,
        isLocked: false,
      };

      currentTime = clipStartTime + durationMs;
      return tClip;
    });

    return {
      story,
      timelineClips,
      tracks: [{ id: 't1', name: 'Track 1' }], // reset tracks
      ui: { selectedClipId: null },
      playback: { ...state.playback, currentTimeMs: 0, isPlaying: false }
    };
  }),

  addTrack: () => set((state) => {
    const newTrackNum = state.tracks.length + 1;
    return {
      tracks: [...state.tracks, { id: `t${Date.now()}`, name: `Track ${newTrackNum}` }]
    };
  }),

  removeTrack: (trackId) => set((state) => ({
    tracks: state.tracks.filter(t => t.id !== trackId),
    timelineClips: state.timelineClips.filter(c => c.trackId !== trackId),
  })),

  addClipToTrack: ({ id, audioSynthesisId, trackId, startTimeMs, durationMs, label, audioPath }) => set((state) => {
    const newClip: TimelineClip = {
      id: id || `tc_${Date.now()}`,
      trackId,
      audioSynthesisId,
      startTimeMs,
      durationMs,
      startOffsetMs: 0,
      endOffsetMs: 0,
      label,
      audioPath,
      isSaved: false,
      isLocked: false,
    };
    return { timelineClips: [...state.timelineClips, newClip] };
  }),

  updateClipDuration: (clipId, durationMs) => set((state) => ({
    timelineClips: state.timelineClips.map(c =>
      c.id === clipId ? { ...c, durationMs } : c
    )
  })),

  moveClip: ({ clipId, trackId, startTimeMs }) => set((state) => ({
    timelineClips: state.timelineClips.map(c =>
      c.id === clipId ? { ...c, trackId, startTimeMs: Math.max(0, startTimeMs) } : c
    )
  })),

  removeClip: (clipId) => set((state) => ({
    timelineClips: state.timelineClips.filter(c => c.id !== clipId),
    ui: { ...state.ui, selectedClipId: state.ui.selectedClipId === clipId ? null : state.ui.selectedClipId }
  })),

  trimClipStart: (clipId, newStartOffsetMs) => set((state) => ({
    timelineClips: state.timelineClips.map(c => {
      if (c.id !== clipId) return c;
      const maxLeftExpansionMs = c.startTimeMs;
      const minAllowedOffsetMs = Math.max(0, c.startOffsetMs - maxLeftExpansionMs);
      const clamped = Math.max(minAllowedOffsetMs, Math.min(newStartOffsetMs, c.durationMs - c.endOffsetMs - 100));
      const diffMs = clamped - c.startOffsetMs;
      return {
        ...c,
        startOffsetMs: clamped,
        startTimeMs: c.startTimeMs + diffMs
      };
    })
  })),

  trimClipEnd: (clipId, newEndOffsetMs) => set((state) => ({
    timelineClips: state.timelineClips.map(c => {
      if (c.id !== clipId) return c;
      const clamped = Math.max(0, Math.min(newEndOffsetMs, c.durationMs - c.startOffsetMs - 100)); // min 100ms
      return { ...c, endOffsetMs: clamped };
    })
  })),

  selectClip: (clipId) => set((state) => ({
    ui: { ...state.ui, selectedClipId: clipId }
  })),

  togglePlayback: () => set((state) => ({
    playback: { ...state.playback, isPlaying: !state.playback.isPlaying }
  })),

  stopPlayback: () => set((state) => ({
    playback: { ...state.playback, isPlaying: false, currentTimeMs: 0 }
  })),

  replayFromStart: () => set((state) => ({
    playback: { ...state.playback, isPlaying: true, currentTimeMs: 0 }
  })),

  seek: (timeMs) => set((state) => ({
    playback: { ...state.playback, currentTimeMs: Math.max(0, timeMs) }
  })),

  setZoom: (level) => set((state) => ({
    playback: { ...state.playback, zoomLevel: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, level)) }
  })),

  splitClipAtTime: (clipId, timeMs) => set((state) => {
    const clip = state.timelineClips.find(c => c.id === clipId);
    if (!clip) return state;

    const effectiveDuration = Math.max(0, clip.durationMs - clip.startOffsetMs - clip.endOffsetMs);
    if (timeMs <= clip.startTimeMs || timeMs >= clip.startTimeMs + effectiveDuration) {
      return state; // outside clip bounds
    }

    const splitOffsetMs = timeMs - clip.startTimeMs;

    // Left clip: original startOffsetMs, but endOffsetMs is adjusted so it ends at splitOffsetMs
    // Right clip: startOffsetMs is adjusted so it starts at splitOffsetMs, original endOffsetMs

    const leftClip: TimelineClip = {
      ...clip,
      id: `tc_${Date.now()}_L`,
      endOffsetMs: clip.durationMs - clip.startOffsetMs - splitOffsetMs,
      isSaved: false,
      isLocked: false,
    };

    const rightClip: TimelineClip = {
      ...clip,
      id: `tc_${Date.now()}_R`,
      startTimeMs: timeMs,
      startOffsetMs: clip.startOffsetMs + splitOffsetMs,
      isSaved: false,
      isLocked: false,
    };

    return {
      timelineClips: [
        ...state.timelineClips.filter(c => c.id !== clipId),
        leftClip,
        rightClip
      ],
      ui: { ...state.ui, selectedClipId: null }
    };
  }),

  duplicateClip: (clipId) => set((state) => {
    const clipToDuplicate = state.timelineClips.find(c => c.id === clipId);
    if (!clipToDuplicate) return state;

    const effectiveDuration = Math.max(0, clipToDuplicate.durationMs - clipToDuplicate.startOffsetMs - clipToDuplicate.endOffsetMs);
    const newStartTimeMs = clipToDuplicate.startTimeMs + effectiveDuration;

    const newClip: TimelineClip = {
      ...clipToDuplicate,
      id: `tc_${Date.now()}_dup`,
      startTimeMs: newStartTimeMs,
      isSaved: false,
      isLocked: false,
    };

    return { timelineClips: [...state.timelineClips, newClip] };
  }),

  toggleClipLock: (clipId) => set((state) => ({
    timelineClips: state.timelineClips.map(c =>
      c.id === clipId ? { ...c, isLocked: !c.isLocked } : c
    )
  })),

  skipToPreviousClip: () => set((state) => {
    const currentTime = state.playback.currentTimeMs;
    let targetTime = 0;

    const sortedClips = [...state.timelineClips].sort((a, b) => a.startTimeMs - b.startTimeMs);

    for (let i = sortedClips.length - 1; i >= 0; i--) {
      const clip = sortedClips[i];
      if (clip && currentTime > clip.startTimeMs + 10) {
        targetTime = clip.startTimeMs;
        break;
      }
    }

    return { playback: { ...state.playback, currentTimeMs: targetTime } };
  }),

  skipToNextClip: () => set((state) => {
    const currentTime = state.playback.currentTimeMs;
    let targetTime = currentTime;

    const sortedClips = [...state.timelineClips].sort((a, b) => a.startTimeMs - b.startTimeMs);

    for (const clip of sortedClips) {
      if (clip.startTimeMs > currentTime + 10) {
        targetTime = clip.startTimeMs;
        break;
      }
    }

    return { playback: { ...state.playback, currentTimeMs: targetTime } };
  }),
}));

export function getEffectiveDurationMs(clip: TimelineClip) {
  return Math.max(0, clip.durationMs - clip.startOffsetMs - clip.endOffsetMs);
}
