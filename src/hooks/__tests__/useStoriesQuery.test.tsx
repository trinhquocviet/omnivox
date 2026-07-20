import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useStoriesQuery, useCreateStoryMutation } from '@/hooks/useStoriesQuery';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

import { invoke } from '@tauri-apps/api/core';

vi.mock('@tauri-apps/api/core');

describe('useStoriesQuery', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches stories successfully', async () => {
    vi.mocked(invoke).mockResolvedValue({ items: [{ id: '1', title: 'Test Story' }] });
    
    const { result } = renderHook(() => useStoriesQuery(), { wrapper: createWrapper() });
    
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.stories).toEqual([{ id: '1', title: 'Test Story' }]);
  });

  it('handles fetch failure', async () => {
    vi.mocked(invoke).mockRejectedValue(new Error('Failed to fetch stories'));
    
    const { result } = renderHook(() => useStoriesQuery(), { wrapper: createWrapper() });
    
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Failed to fetch stories');
  });
});

describe('useCreateStoryMutation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates story successfully', async () => {
    vi.mocked(invoke).mockResolvedValue({ id: '2', title: 'New Story', description: 'Desc' });
    
    const { result } = renderHook(() => useCreateStoryMutation(), { wrapper: createWrapper() });
    
    result.current.mutate({ title: 'New Story', description: 'Desc' });
    
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ id: '2', title: 'New Story', description: 'Desc' });
    expect(invoke).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      payload: { title: 'New Story', description: 'Desc' }
    }));
  });
});
