// types/audioEditor.ts

export interface AudioResource {
  id: string;
  audioSynthesisId: string;
  name: string;
  url: string;
  duration: number;
  arrayBuffer?: ArrayBuffer;
}

export interface TimelineClip {
  id: string;
  isLocal?: boolean;
  resourceId: string;
  audioSynthesisId: string;
  name: string;
  startTime: number;    // seconds from timeline start
  endTime: number;      // seconds from timeline start
  trimStart: number;    // seconds trimmed from source head
  trimEnd: number;      // seconds trimmed from source tail
  sourceDuration: number;
  url: string;
  arrayBuffer?: ArrayBuffer | undefined;
}

export type ZoomLevel = 'min' | 'out' | 'default' | 'in' | 'max';

export interface ClipEditPosition {
  x: number;
  y: number;
}

export interface AudioEditorState {
  // Clips
  clips: TimelineClip[];
  selectedClipId: string | null;
  editToolbarClipId: string | null;
  editToolbarPosition: ClipEditPosition | null;

  // Playback
  currentTime: number;
  isPlaying: boolean;
  duration: number;

  // Zoom
  pixelsPerSecond: number;
  zoomIndex: number;

  // Actions
  setClips: (clips: TimelineClip[]) => void;
  reset: () => void;
  addClip: (resource: AudioResource, startTime: number) => void;
  removeClip: (id: string) => void;
  moveClip: (id: string, newStartTime: number) => void;
  resizeClipHead: (id: string, newTrimStart: number) => void;
  resizeClipTail: (id: string, newTrimEnd: number) => void;
  splitClip: (id: string, atTime: number) => void;
  copyClip: (id: string) => void;

  setCurrentTime: (time: number) => void;
  setIsPlaying: (v: boolean) => void;
  setSelectedClip: (id: string | null) => void;
  setEditToolbarClip: (id: string | null, position?: ClipEditPosition | null) => void;

  zoomIn: () => void;
  zoomOut: () => void;
  setZoomIndex: (index: number) => void;
  canZoomIn: () => boolean;
  canZoomOut: () => boolean;
}
