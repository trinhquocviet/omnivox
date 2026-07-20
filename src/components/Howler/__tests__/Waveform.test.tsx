import { render, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Waveform } from '../Waveform';
import * as useAudioWaveformModule from '../useAudioWaveform';

vi.mock('../useAudioWaveform');

describe('Waveform', () => {
  let mockHowlInstance: any;
  const mockOnSeek = vi.fn();
  
  beforeEach(() => {
    vi.clearAllMocks();
    
    mockHowlInstance = {
      seek: vi.fn().mockReturnValue(30), // current time is 30s
    };

    // Setup requestAnimationFrame mock
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      // Don't actually loop to prevent tests from hanging
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    vi.mocked(useAudioWaveformModule.useAudioWaveform).mockReturnValue({
      audioData: new Float32Array([0.1, 0.5, 0.2, 0.8]),
      isLoading: false,
    });
  });

  it('renders canvas with correct opacity when data is loaded', () => {
    const { container } = render(
      <Waveform
        url="test.wav"
        howlInstance={mockHowlInstance}
        duration={120}
        playing={false}
        onSeek={mockOnSeek}
      />
    );
    
    const canvas = container.querySelector('canvas');
    expect(canvas).toBeInTheDocument();
    expect(canvas).toHaveStyle('opacity: 1');
  });

  it('renders canvas with lower opacity when data is not loaded', () => {
    vi.mocked(useAudioWaveformModule.useAudioWaveform).mockReturnValue({
      audioData: null,
      isLoading: true,
    });

    const { container } = render(
      <Waveform
        url="test.wav"
        howlInstance={mockHowlInstance}
        duration={120}
        playing={false}
        onSeek={mockOnSeek}
      />
    );
    
    const canvas = container.querySelector('canvas');
    expect(canvas).toHaveStyle('opacity: 0.5');
  });

  it('handles click events to seek', () => {
    const { container } = render(
      <Waveform
        url="test.wav"
        howlInstance={mockHowlInstance}
        duration={120}
        playing={false}
        onSeek={mockOnSeek}
      />
    );
    
    const canvas = container.querySelector('canvas');
    
    // Mock getBoundingClientRect
    if (canvas) {
      canvas.getBoundingClientRect = vi.fn().mockReturnValue({
        left: 0,
        width: 800,
      });
      
      fireEvent.click(canvas, { clientX: 400 });
      
      // 400 / 800 * 120 = 60
      expect(mockOnSeek).toHaveBeenCalledWith(60);
    }
  });

  it('starts animation loop when playing is true', () => {
    render(
      <Waveform
        url="test.wav"
        howlInstance={mockHowlInstance}
        duration={120}
        playing={true}
        onSeek={mockOnSeek}
      />
    );
    
    expect(window.requestAnimationFrame).toHaveBeenCalled();
  });
});
