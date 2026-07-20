import { describe, it, expect } from 'vitest';
import {
  getPxPerMs,
  getClipLeftPx,
  getClipWidthPx,
  getTimeFromX,
  snapToGrid,
  formatTimecode,
  getTimelineWidthPx,
  BASE_PX_PER_SEC
} from '@/utils/timeline';

describe('getPxPerMs', () => {
  it('returns correct px/ms at zoom 1.0', () => {
    expect(getPxPerMs(1.0)).toBeCloseTo(BASE_PX_PER_SEC / 1000);
  });

  it('scales linearly with zoom', () => {
    expect(getPxPerMs(2.0)).toBeCloseTo(getPxPerMs(1.0) * 2);
  });
});

describe('getClipLeftPx', () => {
  it('returns correct left px based on start time and zoom', () => {
    expect(getClipLeftPx(1000, 1.0)).toBeCloseTo(BASE_PX_PER_SEC);
    expect(getClipLeftPx(1000, 2.0)).toBeCloseTo(BASE_PX_PER_SEC * 2);
  });
});

describe('getClipWidthPx', () => {
  it('returns correct width based on duration and zoom', () => {
    expect(getClipWidthPx(5000, 1.0)).toBeCloseTo(BASE_PX_PER_SEC * 5);
  });
});

describe('getTimeFromX', () => {
  it('converts px to ms correctly', () => {
    const px = BASE_PX_PER_SEC * 2; // 2 seconds
    expect(getTimeFromX(px, 1.0)).toBeCloseTo(2000);
    expect(getTimeFromX(px, 2.0)).toBeCloseTo(1000);
  });
});

describe('formatTimecode', () => {
  it('formats 0 as 00:00.000', () => {
    expect(formatTimecode(0)).toBe('00:00.000');
  });

  it('formats 61500 as 01:01.500', () => {
    expect(formatTimecode(61500)).toBe('01:01.500');
  });

  it('handles negative input gracefully', () => {
    expect(formatTimecode(-100)).toBe('00:00.000');
  });

  it('handles NaN', () => {
    expect(formatTimecode(NaN)).toBe('00:00.000');
  });
});

describe('snapToGrid', () => {
  it('snaps to nearest 100ms by default', () => {
    expect(snapToGrid(150)).toBe(200);
    expect(snapToGrid(149)).toBe(100);
  });

  it('custom grid size works', () => {
    expect(snapToGrid(249, 500)).toBe(0);
    expect(snapToGrid(250, 500)).toBe(500);
  });
});

describe('getTimelineWidthPx', () => {
  it('returns padding width when no clips', () => {
    expect(getTimelineWidthPx([], 1.0)).toBeCloseTo(
      getClipWidthPx(30000, 1.0) // 30s default padding
    );
  });

  it('calculates width based on furthest clip end time', () => {
    const clips = [
      { startTimeMs: 0, durationMs: 5000, startOffsetMs: 0, endOffsetMs: 0 },
      { startTimeMs: 10000, durationMs: 2000, startOffsetMs: 0, endOffsetMs: 0 } // Ends at 12000ms
    ];
    // maxTimeMs = 12000, padding = 30000 => 42000ms total
    expect(getTimelineWidthPx(clips, 1.0)).toBeCloseTo(getClipWidthPx(42000, 1.0));
  });

  it('factors in start and end offsets correctly', () => {
    const clips = [
      { startTimeMs: 10000, durationMs: 5000, startOffsetMs: 1000, endOffsetMs: 2000 }
      // effective duration = 5000 - 1000 - 2000 = 2000
      // ends at 10000 + 2000 = 12000
    ];
    // maxTimeMs = 12000, padding = 30000 => 42000ms total
    expect(getTimelineWidthPx(clips, 1.0)).toBeCloseTo(getClipWidthPx(42000, 1.0));
  });
});
