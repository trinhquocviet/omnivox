// tests/components/ClipEditToolbar.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ClipEditToolbar } from '../ClipEditToolbar';

const defaultProps = {
  onDelete: vi.fn(),
  onSplit: vi.fn(),
  onCopy: vi.fn(),
  onClose: vi.fn(),
  position: { x: 100, y: 50 },
};

describe('ClipEditToolbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders Delete button', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
    });

    it('renders Split button', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      expect(screen.getByRole('button', { name: /split/i })).toBeInTheDocument();
    });

    it('renders Copy button', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      expect(screen.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    });

    it('has toolbar role', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      expect(screen.getByRole('toolbar')).toBeInTheDocument();
    });
  });

  describe('Actions', () => {
    it('calls onDelete when Delete button is clicked', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: /delete/i }));
      expect(defaultProps.onDelete).toHaveBeenCalledOnce();
    });

    it('calls onClose after Delete', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: /delete/i }));
      expect(defaultProps.onClose).toHaveBeenCalledOnce();
    });

    it('calls onSplit when Split button is clicked', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: /split/i }));
      expect(defaultProps.onSplit).toHaveBeenCalledOnce();
    });

    it('calls onClose after Split', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: /split/i }));
      expect(defaultProps.onClose).toHaveBeenCalledOnce();
    });

    it('calls onCopy when Copy button is clicked', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: /copy/i }));
      expect(defaultProps.onCopy).toHaveBeenCalledOnce();
    });

    it('calls onClose after Copy', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: /copy/i }));
      expect(defaultProps.onClose).toHaveBeenCalledOnce();
    });
  });

  describe('Dismiss on Escape', () => {
    it('calls onClose when Escape key is pressed', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(defaultProps.onClose).toHaveBeenCalledOnce();
    });

    it('does not call onClose for non-Escape keys', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.keyDown(document, { key: 'Enter' });
      expect(defaultProps.onClose).not.toHaveBeenCalled();
    });
  });

  describe('Dismiss on outside click', () => {
    it('calls onClose when clicking outside', () => {
      render(
        <div>
          <ClipEditToolbar {...defaultProps} />
          <button data-testid="outside">Outside</button>
        </div>
      );
      fireEvent.mouseDown(screen.getByTestId('outside'));
      expect(defaultProps.onClose).toHaveBeenCalledOnce();
    });

    it('does not call onClose when clicking inside', () => {
      render(<ClipEditToolbar {...defaultProps} />);
      fireEvent.mouseDown(screen.getByRole('toolbar'));
      expect(defaultProps.onClose).not.toHaveBeenCalled();
    });
  });

  describe('Positioning', () => {
    it('renders inside an absolutely positioned container', () => {
      const { container } = render(<ClipEditToolbar {...defaultProps} position={{ x: 200, y: 80 }} />);
      // The toolbar is wrapped in an absolute div
      const absEl = container.querySelector('.absolute') as HTMLElement;
      expect(absEl).toBeInTheDocument();
    });
  });
});
