// tests/components/Minimap.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Minimap } from '../Minimap';
import type { TimelineClip } from '../types';
import { useAudioEditorStore } from '../store';

vi.mock('../WaveformCanvas', () => ({
  WaveformCanvas: () => <canvas data-testid="waveform-canvas-mock" />
}));

function makeClip(id: string, start: number, end: number): TimelineClip {
  return {
    id, resourceId: 'r1', audioSynthesisId: 'g1', name: 'clip', startTime: start, endTime: end,
    trimStart: 0, trimEnd: 0, sourceDuration: end - start, url: 'blob:test',
  };
}

const defaultProps = {
  clips: [],
  duration: 60,
  scrollLeft: 0,
  visibleWidth: 800,
  totalTimelineWidth: 3600,
  onScrollChange: vi.fn(),
};

describe('Minimap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAudioEditorStore.setState({ currentTime: 0 });
  });

  it('renders without crashing', () => {
    const { container } = render(<Minimap {...defaultProps} />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('renders a canvas element', async () => {
    const { container } = render(<Minimap {...defaultProps} clips={[makeClip('c1', 0, 5)]} />);
    await waitFor(() => {
      expect(screen.getByTestId('waveform-canvas-mock')).toBeInTheDocument();
    });
  });

  it('renders viewport indicator', () => {
    const { container } = render(<Minimap {...defaultProps} />);
    // Should have a div with border-primary class (viewport indicator)
    expect(container.innerHTML).toContain('border-primary');
  });

  it('renders playhead line', () => {
    useAudioEditorStore.setState({ currentTime: 30 });
    const { container } = render(<Minimap {...defaultProps} />);
    // Playhead is a w-[2px] div with bg-primary
    const playhead = container.querySelector('.w-\\[2px\\].bg-primary');
    expect(playhead).toBeInTheDocument();
  });

  it('calls onScrollChange on click', () => {
    const onScrollChange = vi.fn();
    const { container } = render(<Minimap {...defaultProps} onScrollChange={onScrollChange} />);
    const wrapper = container.firstElementChild as HTMLElement;
    Object.defineProperty(wrapper, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, right: 800, bottom: 36, width: 800, height: 36 }),
    });
    fireEvent.pointerDown(wrapper, { clientX: 400 });
    expect(onScrollChange).toHaveBeenCalled();
  });

  it('has correct height', () => {
    const { container } = render(<Minimap {...defaultProps} />);
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveClass('h-6');
  });

  it('has correct width (via resize observer)', () => {
    // With our mock ResizeObserver it assumes 800
    // Minimap uses w-full inherently via parent layout, but the overlay width is calculated
    const { container } = render(<Minimap {...defaultProps} visibleWidth={600} totalTimelineWidth={1200} />);
    const vpIndicator = container.querySelector('.border-2.border-primary\\/50') as HTMLElement;
    expect(vpIndicator).toBeInTheDocument();
    // scale = containerWidth(800) / totalTimelineWidth(1200) = 0.666
    // viewportWidth = 600 * 0.666 = 400
    expect(vpIndicator.style.width).toBe('400px');
  });

  it('viewport indicator narrows when zoomed in (more content than viewport)', () => {
    const { container } = render(
      <Minimap {...defaultProps} visibleWidth={800} totalTimelineWidth={30000} />
    );
    // scale = 800 / 30000 = 0.0266
    // vpWidth = 800 * 0.0266 = 21.33
    const vpIndicator = container.querySelector('.border-2.border-primary\\/50') as HTMLElement;
    expect(vpIndicator).toBeInTheDocument();
    const w = parseFloat(vpIndicator.style.width);
    expect(w).toBeLessThan(800);
  });

  it('viewport indicator is full width when content fits', () => {
    // When content is same as viewport, vpWidth = containerWidth
    const { container } = render(
      <Minimap {...defaultProps} visibleWidth={800} totalTimelineWidth={800} />
    );
    const vpIndicator = container.querySelector('.border-2.border-primary\\/50') as HTMLElement;
    const w = parseFloat(vpIndicator.style.width);
    expect(w).toBeCloseTo(800, 0);
  });
});
