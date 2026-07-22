import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useGenerationQueue } from '@/hooks/useGenerationQueue';
import { invoke } from '@tauri-apps/api/core';
import { tauriCommands } from '@/config/tauri';

describe('useGenerationQueue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    useGenerationQueue.setState({ tasks: [], isProcessing: false });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('fetchTasks fetches from tauri and updates state', async () => {
    vi.mocked(invoke).mockResolvedValueOnce({ items: [{ id: '1', status: 'completed' }], hasMore: false, nextCursor: null });

    await useGenerationQueue.getState().fetchTasks();
    expect(invoke).toHaveBeenCalledWith(tauriCommands.getAudioSyntheses, { limit: 12 });
    expect(useGenerationQueue.getState().tasks).toHaveLength(1);
    expect(useGenerationQueue.getState().tasks[0]!.id).toBe('1');
  });

  it('enqueueTask creates job and refetches', async () => {
    vi.mocked(invoke).mockResolvedValue({ items: [], hasMore: false, nextCursor: null }); // default mock

    await useGenerationQueue.getState().enqueueTask({
      text: 'hello',
      settings: { language: 'en', modelId: 'omnivoice', inferenceSteps: 32 } as any,
      profileId: 'prof1'
    });
    expect(invoke).toHaveBeenCalledWith(tauriCommands.createAudioSynthesis, expect.objectContaining({
      payload: expect.objectContaining({ text: 'hello', profileId: 'prof1' })
    }));
    // After create, it calls fetchTasks which calls get_audio_syntheses
    expect(invoke).toHaveBeenCalledWith(tauriCommands.getAudioSyntheses, { limit: 12 });
  });

  it('removeTask deletes job and refetches', async () => {
    vi.mocked(invoke).mockResolvedValue({ items: [], hasMore: false, nextCursor: null });
    await useGenerationQueue.getState().removeTask('123');
    expect(invoke).toHaveBeenCalledWith(tauriCommands.deleteAudioSynthesis, { id: '123' });
  });

  it('cancelTask cancels job and refetches', async () => {
    vi.mocked(invoke).mockResolvedValue({ items: [], hasMore: false, nextCursor: null });
    await useGenerationQueue.getState().cancelTask('123');
    expect(invoke).toHaveBeenCalledWith(tauriCommands.cancelAudioSynthesis, { id: '123' });
    expect(invoke).toHaveBeenCalledWith(tauriCommands.getAudioSyntheses, { limit: 12 });
  });

  it('retryTask removes old task and enqueues new one', async () => {
    vi.mocked(invoke).mockResolvedValue({ items: [], hasMore: false, nextCursor: null });
    const mockTask = {
      id: '123',
      text: 'hello retry',
      language: 'en',
      modelId: 'omnivoice',
      status: 'failed',
      profileId: 'prof1',
      additionalSettings: JSON.stringify({ inferenceSteps: 10 })
    } as any;

    await useGenerationQueue.getState().retryTask(mockTask);

    expect(invoke).toHaveBeenCalledWith(tauriCommands.deleteAudioSynthesis, { id: '123' });
    expect(invoke).toHaveBeenCalledWith(tauriCommands.createAudioSynthesis, expect.objectContaining({
      payload: expect.objectContaining({
        text: 'hello retry',
        additionalSettings: expect.objectContaining({ inferenceSteps: 10 })
      })
    }));
  });

  it('handles errors gracefully in actions', async () => {
    const errorMock = vi.spyOn(console, 'error').mockImplementation(() => { });

    vi.mocked(invoke).mockImplementationOnce(() => Promise.reject('Network error'));
    await useGenerationQueue.getState().fetchTasks();
    expect(errorMock).toHaveBeenCalledWith('Failed to fetch generation tasks:', 'Network error');

    vi.mocked(invoke).mockImplementationOnce(() => Promise.reject('Enqueue error'));
    await useGenerationQueue.getState().enqueueTask({
      text: 'test',
      settings: { language: 'en', modelId: 'omnivoice', guidanceScale: 2.0, speed: 1.0, inferenceSteps: 32, denoise: true, preprocessPrompt: true, postprocessOutput: true, instruct: '', refText: '', refAudioPath: '' },
      profileId: 'prof1'
    });
    expect(errorMock).toHaveBeenCalledWith('Failed to enqueue task:', 'Enqueue error');

    vi.mocked(invoke).mockImplementationOnce(() => Promise.reject('Delete error'));
    await useGenerationQueue.getState().removeTask('123');
    expect(errorMock).toHaveBeenCalledWith('Failed to delete task:', 'Delete error');

    vi.mocked(invoke).mockImplementationOnce(() => Promise.reject('Cancel error'));
    await useGenerationQueue.getState().cancelTask('123');
    expect(errorMock).toHaveBeenCalledWith('Failed to cancel task:', 'Cancel error');

    errorMock.mockRestore();
  });

  it('retryTask handles bad JSON in additionalSettings', async () => {
    vi.mocked(invoke).mockResolvedValue({ items: [], hasMore: false, nextCursor: null });
    const mockTask = {
      id: '123',
      text: 'hello retry',
      language: 'en',
      modelId: 'omnivoice',
      status: 'failed',
      profileId: 'prof1',
      additionalSettings: 'bad json'
    } as any;

    await useGenerationQueue.getState().retryTask(mockTask);

    expect(invoke).toHaveBeenCalledWith(tauriCommands.createAudioSynthesis, expect.objectContaining({
      payload: expect.objectContaining({
        text: 'hello retry',
        additionalSettings: expect.objectContaining({ inferenceSteps: 32 }) // fallback to defaults
      })
    }));
  });
});
