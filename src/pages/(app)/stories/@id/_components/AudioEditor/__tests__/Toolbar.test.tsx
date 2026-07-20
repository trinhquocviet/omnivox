// tests/components/Toolbar.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Toolbar } from '../Toolbar';
import { useAudioEditorStore, DEFAULT_ZOOM_IDX, ZOOM_STEPS, ZOOM_LABELS } from '../store';

const defaultProps = {
  onPlay: vi.fn(), onPause: vi.fn(), onNext: vi.fn(), onPrev: vi.fn(),
  onZoomIn: vi.fn(), onZoomOut: vi.fn(), onZoomChange: vi.fn(), onZoomReset: vi.fn(), onExport: vi.fn(),
  canZoomIn: true, canZoomOut: true,
  isExporting: false, duration: 0,
  zoomIndex: DEFAULT_ZOOM_IDX,
  maxZoomIndex: ZOOM_STEPS.length - 1,
};

describe('Toolbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAudioEditorStore.setState({ isPlaying: false, currentTime: 0 });
  });

  describe('Play / Pause toggle', () => {
    it('renders Play button when not playing', () => {
      useAudioEditorStore.setState({ isPlaying: false });
      render(<Toolbar {...defaultProps} />);
      expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    });

    it('does not render Pause button when not playing', () => {
      useAudioEditorStore.setState({ isPlaying: false });
      render(<Toolbar {...defaultProps} />);
      expect(screen.queryByRole('button', { name: 'Pause' })).not.toBeInTheDocument();
    });

    it('renders Pause button when playing', () => {
      useAudioEditorStore.setState({ isPlaying: true });
      render(<Toolbar {...defaultProps} />);
      expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    });

    it('calls onPlay when Play clicked', () => {
      useAudioEditorStore.setState({ isPlaying: false });
      render(<Toolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: 'Play' }));
      expect(defaultProps.onPlay).toHaveBeenCalledOnce();
    });

    it('calls onPause when Pause clicked', () => {
      useAudioEditorStore.setState({ isPlaying: true });
      render(<Toolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
      expect(defaultProps.onPause).toHaveBeenCalledOnce();
    });
  });

  describe('Navigation', () => {
    it('calls onPrev when Previous clicked', () => {
      render(<Toolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: 'Play previous' }));
      expect(defaultProps.onPrev).toHaveBeenCalledOnce();
    });

    it('calls onNext when Next clicked', () => {
      render(<Toolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: 'Play next' }));
      expect(defaultProps.onNext).toHaveBeenCalledOnce();
    });
  });

  describe('Zoom range slider', () => {
    it('renders zoom range input', () => {
      render(<Toolbar {...defaultProps} />);
      expect(screen.getByRole('slider', { name: /zoom level/i })).toBeInTheDocument();
    });

    it('range slider has correct min/max', () => {
      render(<Toolbar {...defaultProps} />);
      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('min', '0');
      expect(slider).toHaveAttribute('max', String(ZOOM_STEPS.length - 1));
    });

    it('range slider value reflects zoomIndex', () => {
      render(<Toolbar {...defaultProps} zoomIndex={10} />);
      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('value', '10');
    });

    it('calls onZoomChange when slider moved', () => {
      render(<Toolbar {...defaultProps} />);
      const slider = screen.getByRole('slider');
      fireEvent.change(slider, { target: { value: '5' } });
      expect(defaultProps.onZoomChange).toHaveBeenCalledWith(5);
    });

    it('calls onZoomIn when zoom in clicked', () => {
      render(<Toolbar {...defaultProps} canZoomIn={true} />);
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
      expect(defaultProps.onZoomIn).toHaveBeenCalledOnce();
    });

    it('calls onZoomOut when zoom out clicked', () => {
      render(<Toolbar {...defaultProps} canZoomOut={true} />);
      fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
      expect(defaultProps.onZoomOut).toHaveBeenCalledOnce();
    });

    it('disables Zoom In at max', () => {
      render(<Toolbar {...defaultProps} canZoomIn={false} />);
      expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
    });

    it('disables Zoom Out at min', () => {
      render(<Toolbar {...defaultProps} canZoomOut={false} />);
      expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
    });

    it('shows zoom label for current index', () => {
      render(<Toolbar {...defaultProps} zoomIndex={DEFAULT_ZOOM_IDX} zoomLabel="1x" />);
      expect(screen.getByText('1x')).toBeInTheDocument();
    });

    it('clicking zoom label resets to DEFAULT_ZOOM_IDX', () => {
      render(<Toolbar {...defaultProps} zoomIndex={5} zoomLabel="2x" />);
      fireEvent.click(screen.getByRole('button', { name: /reset zoom/i }));
      expect(defaultProps.onZoomReset).toHaveBeenCalledOnce();
    });
  });

  describe('Export button', () => {
    it('calls onExport when clicked', () => {
      render(<Toolbar {...defaultProps} duration={10} />);
      fireEvent.click(screen.getByRole('button', { name: 'Export' }));
      expect(defaultProps.onExport).toHaveBeenCalledOnce();
    });

    it('is disabled when isExporting', () => {
      render(<Toolbar {...defaultProps} duration={10} isExporting={true} />);
      expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled();
    });

    it('is disabled when duration=0', () => {
      render(<Toolbar {...defaultProps} duration={0} />);
      expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled();
    });
  });

  describe('Time display', () => {
    it('shows currentTime in mm:ss.d format', () => {
      useAudioEditorStore.setState({ currentTime: 65 });
      render(<Toolbar {...defaultProps} duration={120} />);
      expect(screen.getByText(/01:05/)).toBeInTheDocument();
    });

    it('shows duration when >0', () => {
      useAudioEditorStore.setState({ currentTime: 0 });
      render(<Toolbar {...defaultProps} duration={120} />);
      expect(screen.getByText(/02:00/)).toBeInTheDocument();
    });

    it('hides duration divider when duration=0', () => {
      useAudioEditorStore.setState({ currentTime: 0 });
      const { container } = render(<Toolbar {...defaultProps} duration={0} />);
      expect(container.innerHTML).not.toContain('/ ');
    });
  });
});
