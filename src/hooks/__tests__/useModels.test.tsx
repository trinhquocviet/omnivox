import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useModels, useDeleteModel } from '../useModels';
import { api } from '@/config/api';
import toast from 'react-hot-toast/headless';

vi.mock('react-hot-toast/headless', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  }
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

describe('useDeleteModel', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls the API with DELETE method when removing a model', async () => {
    const mockRes = new Response(JSON.stringify({ message: 'success' }), {
      status: 200,
      headers: { 'Content-type': 'application/json' }
    });
    vi.mocked(fetch).mockResolvedValueOnce(mockRes);

    const { result } = renderHook(() => useDeleteModel(), { wrapper: createWrapper() });

    result.current.mutate('model-1');
    
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetch).toHaveBeenCalledWith(api.modelById('model-1'), { method: 'DELETE' });
  });

  it('shows an error toast when the API request fails', async () => {
    const mockRes = new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-type': 'application/json' }
    });
    vi.mocked(fetch).mockResolvedValueOnce(mockRes);

    const { result } = renderHook(() => useDeleteModel(), { wrapper: createWrapper() });

    result.current.mutate('model-1');
    
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(toast.error).toHaveBeenCalledWith('Failed to remove model: Failed to delete model');
  });
});
