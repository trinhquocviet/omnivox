import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useAudioState } from '../useAudioState';

beforeEach(() => {
  global.URL.createObjectURL = vi.fn(() => 'blob:test-url');
  global.URL.revokeObjectURL = vi.fn();
});

describe('useAudioState', () => {
  const mockOnAudioChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('initializes with default values', () => {
    const { result } = renderHook(() => useAudioState(mockOnAudioChange));
    expect(result.current.audioUrl).toBeNull();
    expect(result.current.audioBlob).toBeNull();
    expect(result.current.audioFileName).toBe('');
  });

  it('initializes with provided initial values', () => {
    const { result } = renderHook(() => useAudioState(mockOnAudioChange, 'http://example.com/audio.wav', 'audio.wav'));
    
    expect(result.current.audioUrl).toBe('http://example.com/audio.wav');
    expect(result.current.audioBlob).toBeNull();
    expect(result.current.audioFileName).toBe('audio.wav');
  });

  it('handles setAudio properly', () => {
    const { result } = renderHook(() => useAudioState(mockOnAudioChange));
    
    const mockBlob = new Blob(['audio content'], { type: 'audio/wav' });
    
    act(() => {
      result.current.setAudio(mockBlob, 'blob:test-url', 'recorded.wav');
    });

    expect(result.current.audioBlob).toBe(mockBlob);
    expect(result.current.audioUrl).toBe('blob:test-url');
    expect(result.current.audioFileName).toBe('recorded.wav');
    expect(mockOnAudioChange).toHaveBeenCalledWith(mockBlob, 'blob:test-url');
  });

  it('handles handleFileSelect properly', () => {
    const { result } = renderHook(() => useAudioState(mockOnAudioChange));
    
    const mockFile = new File(['file content'], 'test.wav', { type: 'audio/wav' });
    
    act(() => {
      result.current.handleFileSelect(mockFile);
    });

    expect(result.current.audioBlob).toBe(mockFile);
    expect(result.current.audioFileName).toBe('test.wav');
    expect(result.current.audioUrl).toBe('blob:test-url');
    expect(global.URL.createObjectURL).toHaveBeenCalledWith(mockFile);
    expect(mockOnAudioChange).toHaveBeenCalledWith(mockFile, 'blob:test-url');
  });

  it('handles clearAudio properly and revokes blob URL', () => {
    const { result } = renderHook(() => useAudioState(mockOnAudioChange));
    
    const mockBlob = new Blob(['audio content'], { type: 'audio/wav' });
    
    act(() => {
      result.current.setAudio(mockBlob, 'blob:test-url', 'recorded.wav');
    });
    
    expect(result.current.audioUrl).toBe('blob:test-url');
    
    act(() => {
      result.current.clearAudio();
    });

    expect(result.current.audioUrl).toBeNull();
    expect(result.current.audioBlob).toBeNull();
    expect(result.current.audioFileName).toBe('');
    expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('blob:test-url');
    expect(mockOnAudioChange).toHaveBeenCalledWith(null, null);
  });

  it('does not revokeObjectURL for non-blob initial audio URL', () => {
    const { result } = renderHook(() => useAudioState(mockOnAudioChange, 'http://example.com/audio.wav', 'audio.wav'));
    
    act(() => {
      result.current.clearAudio();
    });

    expect(result.current.audioUrl).toBeNull();
    expect(global.URL.revokeObjectURL).not.toHaveBeenCalled();
  });
});
