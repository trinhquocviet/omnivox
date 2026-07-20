export const BASE_PX_PER_SEC = 200;
export const BASE_PX_PER_MS = BASE_PX_PER_SEC / 1000.0;
export const MAX_ZOOM_IN_TIMES = 3.0;
export const MAX_ZOOM_OUT_TIMES = 15.0;
export const DEFAULT_ZOOM_LEVEL = 1.5;
export const ZOOM_STEP = 0.1;

export const MIN_ZOOM = 1.0 / MAX_ZOOM_OUT_TIMES;
export const MAX_ZOOM = MAX_ZOOM_IN_TIMES;

export function getPxPerMs(zoomLevel: number): number {
  return BASE_PX_PER_MS * zoomLevel;
}

export function getClipLeftPx(startTimeMs: number, zoomLevel: number): number {
  return startTimeMs * getPxPerMs(zoomLevel);
}

export function getClipWidthPx(durationMs: number, zoomLevel: number): number {
  return durationMs * getPxPerMs(zoomLevel);
}

export function getTimeFromX(px: number, zoomLevel: number): number {
  return px / getPxPerMs(zoomLevel);
}

export function snapToGrid(timeMs: number, gridMs: number = 100): number {
  return Math.round(timeMs / gridMs) * gridMs;
}

export function formatTimecode(ms: number): string {
  if (isNaN(ms) || ms < 0) {
    return '00:00.000';
  }
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const milliseconds = Math.floor(ms % 1000);

  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(3, '0')}`;
}

export function getTimelineWidthPx(
  clips: { startTimeMs: number; durationMs: number; startOffsetMs: number; endOffsetMs: number }[],
  zoomLevel: number,
  paddingMs: number = 30000 // 30s padding
): number {
  const maxTimeMs = clips.reduce((max, clip) => {
    if (!clip) {
      return max;
    }
    const effectiveDuration = clip.durationMs - clip.startOffsetMs - clip.endOffsetMs;
    const end = clip.startTimeMs + effectiveDuration;
    return Math.max(max, end);
  }, 0);

  return getClipWidthPx(maxTimeMs + paddingMs, zoomLevel);
}
