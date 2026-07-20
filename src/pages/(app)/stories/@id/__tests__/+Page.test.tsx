import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import StoryEditorPage from '../+Page';
import { useStoryDetailQuery } from '@/hooks/useStoryDetailQuery';
import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { useGenerationQueue } from '@/hooks/useGenerationQueue';
import { invoke } from '@tauri-apps/api/core';

// Mock dependencies
vi.mock('vike-react/usePageContext', () => ({
  usePageContext: () => ({ routeParams: { id: 's1' } })
}));

vi.mock('@/hooks/useStoryDetailQuery');
vi.mock('@/hooks/useAudioSyntheses');
vi.mock('@/hooks/useGenerationQueue');
vi.mock('@tauri-apps/api/core');

// Mock child components
vi.mock('@/components/GenerateForm', () => ({
  GenerateForm: ({ onSubmit, onTextChange, footerExtra }: any) => (
    <div data-testid="generate-form">
      <div data-testid="footer-extra">{footerExtra}</div>
      <button 
        data-testid="mock-submit" 
        onClick={() => onSubmit('This is a test text that is quite long to check if the fallback logic for twenty words works correctly and truncates the string properly when there is no custom name', {})}
      >Submit</button>
      <button data-testid="mock-text-change-true" onClick={() => onTextChange(true)}>Text True</button>
      <button data-testid="mock-text-change-false" onClick={() => onTextChange(false)}>Text False</button>
    </div>
  )
}));

vi.mock('../_components/ResourceList', () => ({
  StoryResourceList: () => <div data-testid="resource-list" />
}));

vi.mock('../_components/EditStoryModal', () => ({
  EditStoryModal: () => <div data-testid="edit-story-modal" />
}));

vi.mock('../_components/AudioEditor', () => ({
  default: () => <div data-testid="audio-editor" />,
  useAudioEditorStore: Object.assign(
    vi.fn((selector) => selector({ clips: [] })),
    {
      getState: () => ({
        reset: vi.fn(),
        setClips: vi.fn(),
        setIsPlaying: vi.fn(),
        clips: [],
        addClip: vi.fn(),
        moveClip: vi.fn(),
        pixelsPerSecond: 10
      })
    }
  )
}));

import userEvent from '@testing-library/user-event';

describe('StoryEditorPage', () => {
  let mockEnqueueTask: any;
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.mocked(invoke).mockResolvedValue({ items: [] }); // For get_profiles

    vi.mocked(useStoryDetailQuery).mockReturnValue({
      storyQuery: { data: { id: 's1', title: 'Test Story', clips: [] }, isLoading: false, isError: false } as any,
    } as any);

    vi.mocked(useAudioSyntheses).mockReturnValue({
      synthesesQuery: { data: [], isLoading: false } as any,
      invalidateSynthesesQuery: vi.fn(),
    } as any);

    mockEnqueueTask = vi.fn();
    vi.mocked(useGenerationQueue).mockReturnValue({
      enqueueTask: mockEnqueueTask,
      isProcessing: false,
    } as any);
  });

  it('renders the editor layout with lazy loaded components', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <StoryEditorPage />
      </QueryClientProvider>
    );

    expect(screen.getByTestId('generate-form')).toBeInTheDocument();
    expect(screen.getByTestId('resource-list')).toBeInTheDocument();

    // AudioEditor is lazy loaded, wait for it
    await waitFor(() => {
      expect(screen.getByTestId('audio-editor')).toBeInTheDocument();
    });
  });

  it('generates audio with fallback name when custom name is empty', async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <StoryEditorPage />
      </QueryClientProvider>
    );

    const submitBtn = screen.getByTestId('mock-submit');
    await user.click(submitBtn);

    expect(mockEnqueueTask).toHaveBeenCalledOnce();
    const calledName = mockEnqueueTask.mock.calls[0][0].name;
    // "This is a test text that is quite long to check if the fallback logic for twenty words works correctly" (20 words)
    expect(calledName).toBe('This is a test text that is quite long to check if the fallback logic for twenty words works correctly');
  });

  it('generates audio with custom name when provided', async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <StoryEditorPage />
      </QueryClientProvider>
    );

    // First simulate text is filled so input becomes enabled
    await user.click(screen.getByTestId('mock-text-change-true'));

    const nameInput = await screen.findByPlaceholderText(/Audio name/i);
    expect(nameInput).toBeEnabled();
    await user.type(nameInput, 'Explicit Custom Name');

    const submitBtn = screen.getByTestId('mock-submit');
    await user.click(submitBtn);

    expect(mockEnqueueTask).toHaveBeenCalledOnce();
    expect(mockEnqueueTask.mock.calls[0][0].name).toBe('Explicit Custom Name');
  });

  it('disables name input when no text is provided', async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <StoryEditorPage />
      </QueryClientProvider>
    );

    const nameInput = await screen.findByPlaceholderText(/Audio name/i);
    
    // Initially disabled
    expect(nameInput).toBeDisabled();

    // Text added -> enabled
    await user.click(screen.getByTestId('mock-text-change-true'));
    expect(nameInput).toBeEnabled();

    // Text removed -> disabled
    await user.click(screen.getByTestId('mock-text-change-false'));
    expect(nameInput).toBeDisabled();
  });
});
