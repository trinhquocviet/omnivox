import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAudioWaveform } from '../useAudioWaveform';

describe('useAudioWaveform', () => {
  let mockFetch: ReturnType<typeof vi.fn>;
  let mockAudioContext: any;
  let mockDecodeAudioData: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    mockFetch = vi.fn().mockResolvedValue({
      arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
    });
    global.fetch = mockFetch as any;

    mockDecodeAudioData = vi.fn().mockResolvedValue({
      getChannelData: vi.fn().mockReturnValue(new Float32Array([0.1, -0.2, 0.3, -0.4, 0.5, -0.6, 0.7, -0.8])),
    });

    mockAudioContext = vi.fn().mockImplementation(function() {
      return {
        decodeAudioData: mockDecodeAudioData,
        close: vi.fn(),
      };
    });
    (global as any).window = { AudioContext: mockAudioContext };
  });

  it('should initialize with null audioData and not loading', () => {
    const { result } = renderHook(() => useAudioWaveform(null));
    expect(result.current.audioData).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('should fetch and process audio data when url is provided', async () => {
    const { result } = renderHook(() => useAudioWaveform('tests/__mocks__/data/sample-audio.wav', 4));

    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(result.current.isLoading).toBe(false);

    expect(mockFetch).toHaveBeenCalledWith('tests/__mocks__/data/sample-audio.wav');
    expect(mockAudioContext).toHaveBeenCalled();
    expect(mockDecodeAudioData).toHaveBeenCalled();
    
    // We requested 4 samples from 8 raw data points. Block size is 2.
    // Block 1: 0.1, -0.2 -> avg abs = (0.1 + 0.2) / 2 = 0.15
    // Block 2: 0.3, -0.4 -> avg abs = (0.3 + 0.4) / 2 = 0.35
    // Block 3: 0.5, -0.6 -> avg abs = (0.5 + 0.6) / 2 = 0.55
    // Block 4: 0.7, -0.8 -> avg abs = (0.7 + 0.8) / 2 = 0.75
    expect(result.current.audioData).toBeInstanceOf(Float32Array);
    expect(result.current.audioData?.length).toBe(4);
    if (result.current.audioData) {
      expect(result.current.audioData[0]).toBeCloseTo(0.15);
      expect(result.current.audioData[1]).toBeCloseTo(0.35);
      expect(result.current.audioData[2]).toBeCloseTo(0.55);
      expect(result.current.audioData[3]).toBeCloseTo(0.75);
    }
  });

  it('should handle fetch errors gracefully', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useAudioWaveform('tests/__mocks__/data/sample-audio.wav', 4));

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(result.current.isLoading).toBe(false);

    expect(result.current.audioData).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalled();
    
    consoleErrorSpy.mockRestore();
  });
});
