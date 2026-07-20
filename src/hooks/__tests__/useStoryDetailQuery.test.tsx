import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useStoryDetailQuery } from '@/hooks/useStoryDetailQuery';
import * as tauriDialog from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';

vi.mock('@tauri-apps/api/core');
vi.mock('@tauri-apps/plugin-dialog');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('useStoryDetailQuery', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches story detail successfully', async () => {
    vi.mocked(invoke).mockResolvedValue({ id: '1', title: 'Story 1', clips: [] });
    
    const { result } = renderHook(() => useStoryDetailQuery('1'), { wrapper: createWrapper() });
    
    await waitFor(() => expect(result.current.storyQuery.isSuccess).toBe(true));
    expect(result.current.storyQuery.data).toEqual({ id: '1', title: 'Story 1', clips: [] });
  });

  it('updates story', async () => {
    vi.mocked(invoke).mockResolvedValue({ id: '1', title: 'Updated' });
    
    const { result } = renderHook(() => useStoryDetailQuery('1'), { wrapper: createWrapper() });
    
    result.current.updateStoryMutation.mutate({ title: 'Updated' });
    
    await waitFor(() => expect(result.current.updateStoryMutation.isSuccess).toBe(true));
    expect(invoke).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      payload: { title: 'Updated' }
    }));
  });

  it('adds clip', async () => {
    vi.mocked(invoke).mockResolvedValue({ id: 'clip1' });
    
    const { result } = renderHook(() => useStoryDetailQuery('1'), { wrapper: createWrapper() });
    
    result.current.addClipMutation.mutate({ audioSynthesisId: 'g1', position: 0 });
    
    await waitFor(() => expect(result.current.addClipMutation.isSuccess).toBe(true));
    expect(invoke).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      payload: { audioSynthesisId: 'g1', position: 0 }
    }));
  });

  it('removes clip', async () => {
    vi.mocked(invoke).mockResolvedValue({ id: '1', title: 'Story 1', clips: [] });
    
    const { result } = renderHook(() => useStoryDetailQuery('1'), { wrapper: createWrapper() });
    
    result.current.removeClipMutation.mutate('clip1');
    
    await waitFor(() => expect(result.current.removeClipMutation.isSuccess).toBe(true));
    expect(invoke).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      clipId: 'clip1'
    }));
  });

  it('reorders clips', async () => {
    vi.mocked(invoke).mockResolvedValue({ id: '1', title: 'Story 1', clips: [] });
    
    const { result } = renderHook(() => useStoryDetailQuery('1'), { wrapper: createWrapper() });
    
    result.current.reorderClipsMutation.mutate([{ id: 'c1', position: 1 }]);
    
    await waitFor(() => expect(result.current.reorderClipsMutation.isSuccess).toBe(true));
    expect(invoke).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      payload: [{ id: 'c1', position: 1 }]
    }));
  });

  it('builds story', async () => {
    vi.mocked(invoke).mockResolvedValue({ id: '1', title: 'Story 1', clips: [] });
    
    const { result } = renderHook(() => useStoryDetailQuery('1'), { wrapper: createWrapper() });
    
    result.current.buildStoryMutation.mutate();
    
    await waitFor(() => expect(result.current.buildStoryMutation.isSuccess).toBe(true));
    expect(invoke).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      id: '1'
    }));
  });

  it('exports story when save dialog returns a path', async () => {
    // Mock save dialog
    vi.mocked(tauriDialog.save).mockResolvedValue('/path/to/save.wav');
    vi.mocked(invoke).mockResolvedValue({ id: '1', title: 'Story 1', clips: [] });

    const { result } = renderHook(() => useStoryDetailQuery('1'), { wrapper: createWrapper() });
    
    await result.current.exportStory();
    
    expect(tauriDialog.save).toHaveBeenCalled();
    expect(invoke).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      savePath: '/path/to/save.wav'
    }));
  });
});
