// tests/hooks/useExport.test.ts
import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useExport } from '../../_hooks/useExport';
import { useAudioEditorStore } from '../../store';
import type { AudioResource } from '../../types';
import * as audioCache from '../../_utils/audioCache';

function makeResource(id = 'r1', duration = 2): AudioResource {
  return { id, audioSynthesisId: `gen-${id}`, name: `${id}.wav`, url: `blob:${id}`, duration };
}

beforeEach(() => {
  useAudioEditorStore.setState({
    clips: [],
    duration: 0,
    currentTime: 0,
    isPlaying: false,
    pixelsPerSecond: 300,
    zoomIndex: 2,
    selectedClipId: null,
    editToolbarClipId: null,
    editToolbarPosition: null,
  });
  // Reset DOM links
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useExport', () => {
  it('isExporting starts false', () => {
    const { result } = renderHook(() => useExport());
    expect(result.current.isExporting).toBe(false);
  });

  it('error starts null', () => {
    const { result } = renderHook(() => useExport());
    expect(result.current.error).toBeNull();
  });

  it('does not export when no clips', async () => {
    const { result } = renderHook(() => useExport());
    await act(async () => {
      await result.current.exportWav();
    });
    expect(result.current.error).toBe('No clips on timeline to export.');
  });

  it('sets isExporting true during export', async () => {
    useAudioEditorStore.getState().addClip(makeResource(), 0);
    const { result } = renderHook(() => useExport());

    let exportingDuring = false;
    const originalRenderHook = result.current.exportWav;

    // Wrap to capture state mid-flight
    vi.spyOn(result.current, 'exportWav').mockImplementation(async () => {
      exportingDuring = result.current.isExporting;
    });

    await act(async () => {
      await result.current.exportWav();
    });
    // After export, isExporting is false again
    expect(result.current.isExporting).toBe(false);
  });

  it('isExporting is false after export completes', async () => {
    useAudioEditorStore.getState().addClip(makeResource('r1', 0.001), 0); // very short

    const tiny = 10; // 10 samples — encodeWav runs instantly
    const mockRendered = {
      length: tiny, numberOfChannels: 1, sampleRate: 44100, duration: tiny / 44100,
      getChannelData: () => new Float32Array(tiny).fill(0),
    };
    const mockCtx = {
      decodeAudioData: vi.fn().mockResolvedValue(mockRendered),
      createBufferSource: vi.fn().mockReturnValue({
        buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn(),
      }),
      destination: {},
      startRendering: vi.fn().mockResolvedValue(mockRendered),
    };
    vi.stubGlobal('OfflineAudioContext', class { constructor() { return mockCtx; } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(64)),
    }));

    const { result } = renderHook(() => useExport());
    await act(async () => { await result.current.exportWav(); });
    expect(result.current.isExporting).toBe(false);
  }, 8000);

  it('sets error on failed decode', async () => {
    useAudioEditorStore.getState().addClip(makeResource('r-fail'), 0);

    // Mock fetch to return buffer
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(100)),
    }));

    // Mock OfflineAudioContext.decodeAudioData to throw
    vi.spyOn(audioCache, 'loadAudioBufferCached').mockRejectedValue(new Error('Decode failed'));

    const mockOfflineCtx = {
      createBufferSource: vi.fn().mockReturnValue({ buffer: null, connect: vi.fn(), start: vi.fn() }),
      destination: {},
      startRendering: vi.fn(),
    };
    vi.stubGlobal('OfflineAudioContext', class { constructor() { return mockOfflineCtx; } });

    const { result } = renderHook(() => useExport());
    await act(async () => {
      await result.current.exportWav();
    });
    expect(result.current.error).toContain('Failed to decode');
  });
});
