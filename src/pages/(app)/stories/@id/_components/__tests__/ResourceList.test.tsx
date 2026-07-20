import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StoryResourceList } from '../ResourceList';
import { useStoryResources } from '@/hooks/useStoryResources';
import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { useGenerationQueue } from '@/hooks/useGenerationQueue';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';
import { useModels } from '@/hooks/useModels';
import { GenerationStatus } from '@/types/synthesis';

// Mock dependencies
vi.mock('@/hooks/useStoryResources');
vi.mock('@/hooks/useAudioSyntheses');
vi.mock('@/hooks/useGenerationQueue');
vi.mock('@/stores/audioPlayerStore');
vi.mock('@/hooks/useModels');

vi.mock('@dnd-kit/core', () => ({
  useDraggable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    transform: null,
    isDragging: false,
  }),
}));

vi.mock('@/components/AudioCard', () => ({
  AudioCard: ({ item }: any) => <div data-testid="resource-clip">{item?.name || item?.text} ({item?.modelName})</div>
}));

describe('StoryResourceList', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    vi.mocked(useStoryResources).mockReturnValue({
      resourcesQuery: { data: [{ 
        id: 'res1', 
        audioSynthesisId: 'gen1', 
        storyId: 's1', 
        name: 'Res 1', 
        createdAt: '',
        synthesis: { id: 'gen1', outputPath: '/path/1', status: GenerationStatus.Completed, generation: { text: 'Hist 1', modelSnapshot: JSON.stringify({ engine: 'omnivoice' }) } }
      }], isLoading: false } as any,
      addResourceMutation: { mutateAsync: vi.fn(), isPending: false } as any,
      removeResourceMutation: { mutateAsync: vi.fn() } as any,
    });

    vi.mocked(useAudioSyntheses).mockReturnValue({
      synthesesQuery: {
        isLoading: false
      } as any,
      data: [
        { id: 'gen1', outputPath: '/path/1', status: GenerationStatus.Completed, generation: { text: 'Hist 1', modelSnapshot: JSON.stringify({ engine: 'omnivoice' }) } },
        { id: 'gen2', outputPath: '/path/2', status: GenerationStatus.Completed, generation: { text: 'Hist 2', modelSnapshot: JSON.stringify({ engine: 'custom-model' }) } }
      ] as any[],
      deleteAudioSynthesis: vi.fn() as any,
      cancelAudioSynthesis: vi.fn() as any,
      loadMore: vi.fn() as any,
      invalidateSynthesesQuery: vi.fn() as any,
    });

    vi.mocked(useGenerationQueue).mockReturnValue({
      tasks: [],
      enqueueTask: vi.fn(),
      isProcessing: false,
      updateTaskComplete: vi.fn(),
      updateTaskError: vi.fn(),
    } as any);

    vi.mocked(useAudioPlayerStore).mockReturnValue({
      showPlayer: vi.fn(),
    } as any);

    vi.mocked(useModels).mockReturnValue({
      models: [{ id: 'custom-model', name: 'Custom Model Name', type: 'local', path: '', version: '' }],
    } as any);
  });

  it('renders combined resources correctly with model names resolved', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <StoryResourceList storyId="s1" />
      </QueryClientProvider>
    );

    // Gen1 is in resources, engine is 'omnivoice'
    expect(screen.getByTestId('resource-clip')).toHaveTextContent('Res 1 (omnivoice)');
  });

  it('shows available history in the add modal', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <StoryResourceList storyId="s1" />
      </QueryClientProvider>
    );

    // Click 'Add audio'
    fireEvent.click(screen.getByText('Add audio'));

    // The modal should show gen2 since gen1 is already a resource
    // Also tests that 'custom-model' ID was resolved to 'Custom Model Name'
    expect(screen.getByText('Hist 2')).toBeInTheDocument();
    expect(screen.getByText('Custom Model Name')).toBeInTheDocument();
  });
});
