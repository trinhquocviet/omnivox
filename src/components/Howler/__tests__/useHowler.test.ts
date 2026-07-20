import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useHowler } from '../useHowler';

// Mock howler
vi.mock('howler', () => {
  return {
    Howler: {
      html5PoolSize: 10,
    },
    Howl: vi.fn().mockImplementation(function (options: any) {
      return {
        duration: () => 120,
        playing: vi.fn().mockReturnValue(false),
        play: vi.fn().mockImplementation(function (this: any) {
          options.onplay?.();
          this.playing = vi.fn().mockReturnValue(true);
        }),
        pause: vi.fn().mockImplementation(function (this: any) {
          options.onpause?.();
          this.playing = vi.fn().mockReturnValue(false);
        }),
        seek: vi.fn(),
        unload: vi.fn(),
        triggerLoad: () => options.onload?.(),
        triggerEnd: () => options.onend?.(),
        triggerStop: () => options.onstop?.(),
      };
    }),
  };
});

import { Howl } from 'howler';

describe('useHowler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initialize with default values when url is null', () => {
    const { result } = renderHook(() => useHowler(null));
    expect(result.current.playing).toBe(false);
    expect(result.current.duration).toBe(0);
    expect(result.current.howlInstance).toBeNull();
  });

  it('should create Howl instance when url is provided', () => {
    const { result, rerender } = renderHook(() => useHowler('tests/__mocks__/data/sample-audio.wav'));

    expect(Howl).toHaveBeenCalledWith(expect.objectContaining({
      src: ['tests/__mocks__/data/sample-audio.wav'],
      html5: true,
    }));

    rerender();
    expect(result.current.howlInstance).not.toBeNull();
  });

  it('should handle onload and set duration', () => {
    const { result, rerender } = renderHook(() => useHowler('tests/__mocks__/data/sample-audio.wav'));
    rerender();

    act(() => {
      (result.current.howlInstance as any).triggerLoad();
    });

    expect(result.current.duration).toBe(120);
  });

  it('should handle play and pause', () => {
    const { result, rerender } = renderHook(() => useHowler('tests/__mocks__/data/sample-audio.wav'));
    rerender();

    act(() => {
      result.current.togglePlay();
    });

    expect(result.current.howlInstance?.play).toHaveBeenCalled();
    expect(result.current.playing).toBe(true);

    act(() => {
      result.current.togglePlay();
    });

    expect(result.current.howlInstance?.pause).toHaveBeenCalled();
    expect(result.current.playing).toBe(false);
  });

  it('should handle onEnd callback', () => {
    const onEndMock = vi.fn();
    const { result, rerender } = renderHook(() => useHowler('tests/__mocks__/data/sample-audio.wav', onEndMock));
    rerender();

    act(() => {
      (result.current.howlInstance as any).triggerEnd();
    });

    expect(result.current.playing).toBe(false);
    expect(onEndMock).toHaveBeenCalled();
  });

  it('should seek to specific time', () => {
    const { result, rerender } = renderHook(() => useHowler('tests/__mocks__/data/sample-audio.wav'));
    rerender();

    act(() => {
      result.current.seek(50);
    });

    expect(result.current.howlInstance?.seek).toHaveBeenCalledWith(50);
  });

  it('should cleanup on unmount', () => {
    const { result, unmount, rerender } = renderHook(() => useHowler('tests/__mocks__/data/sample-audio.wav'));
    rerender();
    const instance = result.current.howlInstance;

    unmount();

    expect(instance?.unload).toHaveBeenCalled();
  });
});
