import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useSynthesisActions } from '../useSynthesisActions';
import { GenerationStatus } from '@/types/synthesis';
import { save } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import { tauriCommands } from '@/config/tauri';
import { playAudio } from '@/utils/audio';
import { confirmAction } from '@/utils/dialog';
import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { useGenerationQueue } from '@/hooks/useGenerationQueue';

// Mock dependencies
vi.mock('@tauri-apps/plugin-dialog', () => ({
  save: vi.fn(),
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

vi.mock('@/utils/audio', () => ({
  playAudio: vi.fn(),
}));

vi.mock('@/utils/dialog', () => ({
  confirmAction: vi.fn((_, onConfirm) => onConfirm()),
}));

vi.mock('@/hooks/useAudioSyntheses', () => ({
  useAudioSyntheses: vi.fn(),
}));

vi.mock('@/hooks/useGenerationQueue', () => ({
  useGenerationQueue: vi.fn(),
}));

describe('useSynthesisActions', () => {
  const mockDeleteAudioSynthesis = vi.fn();
  const mockInvalidateSynthesesQuery = vi.fn();
  const mockEnqueueTask = vi.fn();
  const mockCancelTask = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    
    vi.mocked(useAudioSyntheses).mockReturnValue({
      deleteAudioSynthesis: mockDeleteAudioSynthesis,
      invalidateSynthesesQuery: mockInvalidateSynthesesQuery,
    } as any);

    vi.mocked(useGenerationQueue).mockReturnValue({
      enqueueTask: mockEnqueueTask,
      cancelTask: mockCancelTask,
    } as any);
  });

  const defaultProps = {
    id: 'test-id',
    status: GenerationStatus.Completed,
    text: 'test text',
    language: 'en',
    modelId: 'test-model',
    audioPath: '/path/to/audio.wav',
  };

  describe('handlePlay', () => {
    it('should call playAudio if status is completed and audioPath exists', () => {
      const { result } = renderHook(() => useSynthesisActions(defaultProps));
      
      act(() => {
        result.current.handlePlay();
      });

      expect(playAudio).toHaveBeenCalledWith('/path/to/audio.wav', 'test text');
    });

    it('should not call playAudio if status is not completed', () => {
      const { result } = renderHook(() => useSynthesisActions({
        ...defaultProps,
        status: GenerationStatus.Pending,
      }));
      
      act(() => {
        result.current.handlePlay();
      });

      expect(playAudio).not.toHaveBeenCalled();
    });

    it('should not call playAudio if audioPath is missing', () => {
      const { result } = renderHook(() => useSynthesisActions({
        ...defaultProps,
        audioPath: undefined,
      }));
      
      act(() => {
        result.current.handlePlay();
      });

      expect(playAudio).not.toHaveBeenCalled();
    });
  });

  describe('handleDownload', () => {
    it('should not do anything if audioPath is missing', async () => {
      const { result } = renderHook(() => useSynthesisActions({
        ...defaultProps,
        audioPath: undefined,
      }));
      
      await act(async () => {
        await result.current.handleDownload();
      });

      expect(save).not.toHaveBeenCalled();
      expect(invoke).not.toHaveBeenCalled();
    });

    it('should not invoke downloadAudioSynthesis if savePath is cancelled (null)', async () => {
      vi.mocked(save).mockResolvedValue(null);
      
      const { result } = renderHook(() => useSynthesisActions(defaultProps));
      
      await act(async () => {
        await result.current.handleDownload();
      });

      expect(save).toHaveBeenCalledWith({
        filters: [{ name: 'Audio', extensions: ['wav'] }],
        defaultPath: 'generation_test-id.wav'
      });
      expect(invoke).not.toHaveBeenCalled();
    });

    it('should invoke downloadAudioSynthesis with correct parameters when save is confirmed', async () => {
      const mockSavePath = '/saved/path.wav';
      vi.mocked(save).mockResolvedValue(mockSavePath);
      
      const { result } = renderHook(() => useSynthesisActions(defaultProps));
      
      await act(async () => {
        await result.current.handleDownload();
      });

      expect(save).toHaveBeenCalled();
      expect(invoke).toHaveBeenCalledWith(tauriCommands.downloadAudioSynthesis, {
        id: 'test-id',
        savePath: mockSavePath,
      });
    });

    it('should catch and log errors during download process', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const error = new Error('Test error');
      vi.mocked(save).mockRejectedValue(error);
      
      const { result } = renderHook(() => useSynthesisActions(defaultProps));
      
      await act(async () => {
        await result.current.handleDownload();
      });

      expect(consoleSpy).toHaveBeenCalledWith('Failed to download:', error);
      consoleSpy.mockRestore();
    });
  });

  describe('handleRegenerate', () => {
    it('should call regenerateAudioSynthesis command and invalidate query', async () => {
      const { result } = renderHook(() => useSynthesisActions(defaultProps));
      
      await act(async () => {
        await result.current.handleRegenerate();
      });

      expect(invoke).toHaveBeenCalledWith(tauriCommands.regenerateAudioSynthesis, { id: 'test-id' });
      expect(mockInvalidateSynthesesQuery).toHaveBeenCalled();
    });
  });

  describe('handleDelete', () => {
    it('should call confirmAction and then deleteAudioSynthesis with id', async () => {
      const { result } = renderHook(() => useSynthesisActions(defaultProps));
      
      await act(async () => {
        await result.current.handleDelete();
      });

      expect(confirmAction).toHaveBeenCalled();
      expect(mockDeleteAudioSynthesis).toHaveBeenCalledWith('test-id');
    });
  });

  describe('handleCancel', () => {
    it('should call cancelTask with id', async () => {
      const { result } = renderHook(() => useSynthesisActions(defaultProps));
      
      await act(async () => {
        await result.current.handleCancel();
      });

      expect(mockCancelTask).toHaveBeenCalledWith('test-id');
    });
  });
});
