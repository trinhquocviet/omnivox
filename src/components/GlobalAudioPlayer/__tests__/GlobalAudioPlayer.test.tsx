import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GlobalAudioPlayer } from '@/components/GlobalAudioPlayer';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';

// Create a stable mock instance
const mockHowlInstance = {
  playing: () => false,
  play: vi.fn(),
  pause: vi.fn(),
  seek: vi.fn(),
  mute: vi.fn(),
};

// Mock useHowler
vi.mock('@/components/Howler', () => {
  return {
    useHowler: vi.fn(() => ({
      howlInstance: mockHowlInstance,
      playing: false,
      duration: 10,
      togglePlay: vi.fn(),
      seek: vi.fn(),
    })),
    Waveform: () => <div data-testid="waveform" />
  };
});

// Mock tauri invoke and convertFileSrc
import { invoke, convertFileSrc } from '@tauri-apps/api/core';

describe('GlobalAudioPlayer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAudioPlayerStore.setState({
      isVisible: false,
      isPlaying: false,
      audioUrl: null,
      title: null,
      autoClose: false,
    });
  });

  it('renders invisibly when isVisible=false', () => {
    const { container } = render(<GlobalAudioPlayer />);
    
    // In actual implementation it renders but with opacity-0 and pointer-events-none
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass('opacity-0');
  });

  it('renders visibly and shows title when isVisible=true', () => {
    useAudioPlayerStore.setState({ isVisible: true, audioUrl: 'blob:test', title: 'Test Audio' });
    render(<GlobalAudioPlayer />);
    
    expect(screen.getByText('Test Audio')).toBeInTheDocument();
  });

  it('handles play/pause button toggle', () => {
    useAudioPlayerStore.setState({ isVisible: true, audioUrl: 'blob:test' });
    render(<GlobalAudioPlayer />);
    
    const playBtn = screen.getByTitle('Play/Pause');
    expect(useAudioPlayerStore.getState().isPlaying).toBe(false);
    
    act(() => {
      fireEvent.click(playBtn);
    });
    
    expect(useAudioPlayerStore.getState().isPlaying).toBe(true);
  });

  it('handles close button', () => {
    useAudioPlayerStore.setState({ isVisible: true, audioUrl: 'blob:test' });
    render(<GlobalAudioPlayer />);
    
    const closeBtn = screen.getByTitle('Close');
    act(() => {
      fireEvent.click(closeBtn);
    });
    
    expect(useAudioPlayerStore.getState().isVisible).toBe(false);
  });

  it('fetches local file via invoke if path is not an http or blob URL', async () => {
    useAudioPlayerStore.setState({ isVisible: true, audioUrl: '/path/to/local.wav' });
    
    await act(async () => {
      render(<GlobalAudioPlayer />);
    });
    
    // Check if convertFileSrc was called
    expect(convertFileSrc).toHaveBeenCalledWith('/path/to/local.wav');
  });
});
