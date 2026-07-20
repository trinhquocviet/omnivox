// utils/timeFormat.ts

function getMinutesAndSeconds(totalSeconds: number): { minutes: number; seconds: number } {
  return {
    minutes: (totalSeconds / 60) | 0,
    seconds: totalSeconds % 60
  };
}

/**
 * Format seconds as mm:ss
 */
export function formatTime(totalSeconds: number): string {
  const { minutes, seconds } = getMinutesAndSeconds(totalSeconds);
  return `${String(minutes).padStart(2, '0')}:${String(seconds | 0).padStart(2, '0')}`;
}

/**
 * Format seconds with decimals for cursor display
 */
export function formatTimePrecise(totalSeconds: number): string {
  const { minutes, seconds } = getMinutesAndSeconds(totalSeconds);
  return `${String(minutes).padStart(2, '0')}:${seconds.toFixed(2).padStart(5, '0')}`;
}

const MIN_PIXEL_GAP = 50;
const TICK_CANDIDATES = [1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600];

/**
 * Get the time interval (in seconds) between ruler tick marks
 * based on current pixels-per-second.
 * Goal: keep ticks at least ~50px apart.
 */
export function getTickInterval(pixelsPerSecond: number): number {
  for (const interval of TICK_CANDIDATES) {
    if (interval * pixelsPerSecond >= MIN_PIXEL_GAP) {
      return interval;
    }
  }
  return TICK_CANDIDATES[TICK_CANDIDATES.length - 1]!;
}

/**
 * Get sub-tick interval (minor ticks between major ticks)
 */
export function getSubTickInterval(tickInterval: number): number {
  if (tickInterval >= 60) return 30;
  if (tickInterval >= 10) return 5;
  if (tickInterval >= 5) return 1;
  return tickInterval / 4;
}
