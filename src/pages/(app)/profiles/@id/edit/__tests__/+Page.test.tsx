import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import EditProfilePage from '../+Page';
import { EditProfileHeaderActions } from '../EditProfileHeaderActions';
import { invoke } from '@tauri-apps/api/core';
import { usePageContext } from 'vike-react/usePageContext';
import userEvent from '@testing-library/user-event';
import { tauriCommands } from '@/config/tauri';

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
  convertFileSrc: vi.fn((path) => `asset://${path}`),
}));

vi.mock('vike-react/usePageContext', () => ({
  usePageContext: vi.fn(),
}));

vi.mock('react-hot-toast/headless', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@pagesApp/profiles/_validations', () => ({
  validateProfileForm: vi.fn(() => true),
}));

vi.mock('@/hooks/useModels', () => ({
  useModels: () => ({
    models: [{ id: 'omnivoice', name: 'OmniVox v2', type: 'local', path: '', version: '' }],
    isLoading: false,
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
    refetch: vi.fn()
  })
}));

vi.mock('../../../_components/ReferenceAudio', () => ({
  default: ({ onAudioChange, initialAudioUrl, initialAudioFileName }: any) => (
    <div data-testid="reference-audio">
      <span data-testid="audio-url">{initialAudioUrl || 'none'}</span>
      <span data-testid="audio-file">{initialAudioFileName || 'none'}</span>
      <button onClick={() => onAudioChange(new Blob(['test']), 'blob:test')}>Set Audio</button>
    </div>
  ),
  blobToWav: vi.fn().mockResolvedValue(new Blob(['wav'])),
  trimSilenceFromBlob: vi.fn().mockResolvedValue(new Blob(['wav'])),
}));

beforeEach(() => {
  vi.clearAllMocks();
  
  if (!document.getElementById('header-actions')) {
    const div = document.createElement('div');
    div.id = 'header-actions';
    document.body.appendChild(div);
  }
});

describe('EditProfilePage', () => {
  it('shows loading state initially and fetches profile', async () => {
    vi.mocked(usePageContext).mockReturnValue({
      routeParams: { id: '123' },
    } as any);

    vi.mocked(invoke).mockResolvedValueOnce({
      id: '123',
      title: 'Test Profile',
      language: 'auto',
      refText: 'Test text',
      instruct: 'Test instruct',
      modelId: 'omnivoice',
      refAudioPath: '/path/to/audio.wav',
    });

    render(<EditProfilePage />);

    expect(document.querySelector('.loading-spinner')).toBeInTheDocument();
    
    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith(tauriCommands.getProfile, { id: '123' });
    });

    expect(document.querySelector('.loading-spinner')).not.toBeInTheDocument();
  });

  it('populates form fields correctly after fetching profile', async () => {
    vi.mocked(usePageContext).mockReturnValue({
      routeParams: { id: '123' },
    } as any);

    vi.mocked(invoke).mockResolvedValueOnce({
      id: '123',
      title: 'Test Profile',
      language: 'auto',
      refText: 'Test text',
      instruct: 'Test instruct',
      modelId: 'omnivoice',
      refAudioPath: '/path/to/audio.wav',
    });

    render(<EditProfilePage />);

    await waitFor(() => {
      expect(document.querySelector('.loading-spinner')).not.toBeInTheDocument();
    });

    expect(screen.getByDisplayValue('Test Profile')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test text')).toBeInTheDocument();
    expect(screen.getByText(/Test instruct/)).toBeInTheDocument();
    
    expect(screen.getByTestId('audio-url')).toHaveTextContent('asset:///path/to/audio.wav');
    expect(screen.getByTestId('audio-file')).toHaveTextContent('audio.wav');
  });

  it('updates profile and redirects on submit', async () => {
    vi.mocked(usePageContext).mockReturnValue({
      routeParams: { id: '123' },
    } as any);

    vi.mocked(invoke).mockResolvedValueOnce({
      id: '123',
      title: 'Test Profile',
      language: 'auto',
      refText: 'Test text',
      instruct: 'Test instruct',
      modelId: 'omnivoice',
      refAudioPath: '/path/to/audio.wav',
    });

    render(
      <>
        <EditProfileHeaderActions />
        <EditProfilePage />
      </>
    );

    await waitFor(() => {
      expect(document.querySelector('.loading-spinner')).not.toBeInTheDocument();
    });

    const user = userEvent.setup();
    const btn = screen.getByRole('button', { name: /Save/i });

    await user.click(screen.getByText('Set Audio'));

    await user.click(btn);

    await waitFor(() => {
      expect(invoke).toHaveBeenCalledWith(tauriCommands.updateProfile, expect.any(Object));
    });
  });
});
