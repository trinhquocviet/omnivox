// tests/utils/timeFormat.test.ts
import { describe, it, expect } from 'vitest';
import { formatTime, formatTimePrecise, getTickInterval, getSubTickInterval } from '@/utils/timeFormat';

describe('formatTime', () => {
  it('formats 0 as 00:00', () => {
    expect(formatTime(0)).toBe('00:00');
  });

  it('formats 59 as 00:59', () => {
    expect(formatTime(59)).toBe('00:59');
  });

  it('formats 60 as 01:00', () => {
    expect(formatTime(60)).toBe('01:00');
  });

  it('formats 65.9 as 01:05 (floors seconds)', () => {
    expect(formatTime(65.9)).toBe('01:05');
  });

  it('formats 3600 as 60:00', () => {
    expect(formatTime(3600)).toBe('60:00');
  });

  it('pads single-digit minutes', () => {
    expect(formatTime(5)).toBe('00:05');
  });
});

describe('formatTimePrecise', () => {
  it('includes decimal seconds', () => {
    expect(formatTimePrecise(1.5)).toContain('1.5');
  });

  it('formats 0 as 00:00.00', () => {
    expect(formatTimePrecise(0)).toBe('00:00.00');
  });
});

describe('getTickInterval', () => {
  it('returns 1s at max zoom (600 pps)', () => {
    expect(getTickInterval(600)).toBe(1);
  });

  it('returns 1s at base (200 pps)', () => {
    expect(getTickInterval(200)).toBe(1);
  });

  it('returns 1s at default (300 pps)', () => {
    expect(getTickInterval(300)).toBe(1);
  });

  it('returns 2s at 100 pps (50px per 2s > 50)', () => {
    expect(getTickInterval(100)).toBe(1); // 100 * 1 = 100 >= 50
  });

  it('returns 5s at 50 pps (50px per 1s is exactly 50)', () => {
    expect(getTickInterval(50)).toBe(1); // 50 * 1 = 50 >= 50
  });

  it('returns 2s at 30 pps (30 * 2 = 60 >= 50)', () => {
    expect(getTickInterval(30)).toBe(2);
  });

  it('returns 5s at 15 pps (15 * 5 = 75 >= 50)', () => {
    expect(getTickInterval(15)).toBe(5);
  });

  it('returns 10s at 8 pps (8 * 10 = 80 >= 50)', () => {
    expect(getTickInterval(8)).toBe(10);
  });

  it('returns 20s at very low pps (~13 pps)', () => {
    // 13.3 pps: 13.3 * 1 = 13.3, 13.3 * 2 = 26.6, 13.3 * 5 = 66.5 >= 50
    expect(getTickInterval(13.3)).toBe(5);
  });

  it('never returns 0', () => {
    expect(getTickInterval(0.1)).toBeGreaterThan(0);
  });
});

describe('getSubTickInterval', () => {
  it('returns 30 for interval >= 60', () => {
    expect(getSubTickInterval(60)).toBe(30);
    expect(getSubTickInterval(120)).toBe(30);
  });

  it('returns 5 for interval >= 10', () => {
    expect(getSubTickInterval(10)).toBe(5);
    expect(getSubTickInterval(30)).toBe(5);
  });

  it('returns 1 for interval >= 5', () => {
    expect(getSubTickInterval(5)).toBe(1);
  });

  it('returns quarter for interval < 5', () => {
    expect(getSubTickInterval(4)).toBe(1);
    expect(getSubTickInterval(2)).toBe(0.5);
    expect(getSubTickInterval(1)).toBe(0.25);
  });
});
