// tests/components/AudioClip.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DndContext } from '@dnd-kit/core';
import { AudioClip } from '../AudioClip';
import type { TimelineClip } from '../types';
import { useAudioEditorStore } from '../store';

vi.mock('../WaveformCanvas', () => ({
  WaveformCanvas: () => <div data-testid="waveform-canvas-mock" />
}));

const makeClip = (overrides: Partial<TimelineClip> = {}): TimelineClip => ({
  id: 'clip-1',
  resourceId: 'res-1',
  audioSynthesisId: 'gen-1',
  name: 'test-audio',
  startTime: 0,
  endTime: 5,
  trimStart: 0,
  trimEnd: 0,
  sourceDuration: 5,
  url: 'blob:test',
  ...overrides,
});

const defaultProps = {
  pixelsPerSecond: 300,
  isSelected: false,
  showEditToolbar: false,
  onDelete: vi.fn(),
  onSplit: vi.fn(),
  onCopy: vi.fn(),
  onSelect: vi.fn(),
  onResizeHead: vi.fn(),
  onResizeTail: vi.fn(),
  onCloseToolbar: vi.fn(),
  onOpenToolbar: vi.fn(),
  onSeek: vi.fn(),
};

function renderWithDnd(clip: TimelineClip, props = {}) {
  return render(
    <DndContext>
      <div style={{ position: 'relative', width: '2000px', height: '200px' }}>
        <AudioClip clip={clip} {...defaultProps} {...props} />
      </div>
    </DndContext>
  );
}

describe('AudioClip', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAudioEditorStore.setState({ currentTime: 0 });
  });

  describe('Rendering', () => {
    it('renders the clip name', () => {
      renderWithDnd(makeClip());
      expect(screen.getByText('test-audio')).toBeInTheDocument();
    });

    it('renders the clip duration', () => {
      renderWithDnd(makeClip({ startTime: 0, endTime: 5 }));
      expect(screen.getByText(/5\.0s/)).toBeInTheDocument();
    });

    it('is positioned based on startTime * pps', () => {
      const { container } = renderWithDnd(makeClip({ startTime: 2 }));
      const clipEl = container.querySelector('[style*="left"]') as HTMLElement;
      expect(clipEl!.style.left).toBe('600px');
    });
  });

  describe('Selection', () => {
    it('calls onSelect when clicked', () => {
      renderWithDnd(makeClip());
      // Click on the clip body (find via text)
      fireEvent.click(screen.getByText('test-audio'));
      expect(defaultProps.onSelect).toHaveBeenCalledWith('clip-1');
    });

    it('applies selected styles when isSelected=true', () => {
      const { container } = renderWithDnd(makeClip(), { isSelected: true });
      // Should have border-primary class somewhere
      expect(container.innerHTML).toContain('border-primary');
    });
  });

  describe('Edit toolbar', () => {
    it('shows edit toolbar when showEditToolbar=true and cursor within clip', () => {
      useAudioEditorStore.setState({ currentTime: 2.5 });
      renderWithDnd(makeClip({ startTime: 0, endTime: 5 }), {
        showEditToolbar: true,
      });
      expect(screen.getByRole('toolbar')).toBeInTheDocument();
    });

    it('does not show edit toolbar when cursor is outside clip', () => {
      useAudioEditorStore.setState({ currentTime: 6 }); // outside
      renderWithDnd(makeClip({ startTime: 0, endTime: 5 }), {
        showEditToolbar: true,
      });
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });

    it('does not show edit toolbar when showEditToolbar=false', () => {
      renderWithDnd(makeClip(), {
        showEditToolbar: false,
        currentTime: 2.5,
      });
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });
  });

  describe('Toolbar actions', () => {
    function renderWithToolbar(props = {}) {
      return renderWithDnd(makeClip(), {
        showEditToolbar: true,
        ...props,
      });
    }

    it('calls onDelete when delete button clicked', () => {
      useAudioEditorStore.setState({ currentTime: 2.5 });
      renderWithToolbar({});
      fireEvent.click(screen.getByRole('button', { name: /delete/i }));
      expect(defaultProps.onDelete).toHaveBeenCalledWith('clip-1');
    });

    it('calls onSplit with correct args when Split is clicked', () => {
      useAudioEditorStore.setState({ currentTime: 2.5 });
      renderWithToolbar({});
      fireEvent.click(screen.getByRole('button', { name: /split/i }));
      expect(defaultProps.onSplit).toHaveBeenCalledWith('clip-1', 2.5);
    });

    it('calls onCopy when copy button clicked', () => {
      useAudioEditorStore.setState({ currentTime: 2.5 });
      renderWithToolbar({});
      fireEvent.click(screen.getByRole('button', { name: /copy/i }));
      expect(defaultProps.onCopy).toHaveBeenCalledWith('clip-1');
    });
  });

  describe('Resize handles', () => {
    it('renders head handle visible on hover group', () => {
      const { container } = renderWithDnd(makeClip());
      // Handles have cursor-ew-resize
      const handles = container.querySelectorAll('.cursor-ew-resize');
      expect(handles.length).toBe(2); // head + tail
    });

    it('triggers onResizeHead on head mousedown + mousemove', () => {
      const { container } = renderWithDnd(makeClip());
      const [headHandle] = container.querySelectorAll('.cursor-ew-resize');

      fireEvent.mouseDown(headHandle!, { clientX: 100 });
      fireEvent.mouseMove(document, { clientX: 130 }); // +30px = +0.1s at 300pps
      fireEvent.mouseUp(document);

      expect(defaultProps.onResizeHead).toHaveBeenCalled();
    });

    it('triggers onResizeTail on tail mousedown + mousemove', () => {
      const { container } = renderWithDnd(makeClip());
      const handles = container.querySelectorAll('.cursor-ew-resize');
      const tailHandle = handles[1];

      fireEvent.mouseDown(tailHandle!, { clientX: 100 });
      fireEvent.mouseMove(document, { clientX: 70 }); // -30px
      fireEvent.mouseUp(document);

      expect(defaultProps.onResizeTail).toHaveBeenCalled();
    });
  });
});
