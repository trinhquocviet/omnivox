import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SelectBadge } from '../SelectBadge';

describe('SelectBadge', () => {
  const mockOption = { label: 'Test Label', value: 'test-value' };

  it('renders correctly with the given option', () => {
    render(<SelectBadge option={mockOption} onRemove={vi.fn()} size="md" />);
    expect(screen.getByText('Test Label')).toBeInTheDocument();
  });

  it('applies the correct sizing variants', () => {
    const { rerender } = render(<SelectBadge option={mockOption} onRemove={vi.fn()} size="xs" />);
    expect(screen.getByText('Test Label').closest('span')).toHaveClass('badge-xs');

    rerender(<SelectBadge option={mockOption} onRemove={vi.fn()} size="sm" />);
    expect(screen.getByText('Test Label').closest('span')).toHaveClass('badge-sm');

    rerender(<SelectBadge option={mockOption} onRemove={vi.fn()} size="md" />);
    expect(screen.getByText('Test Label').closest('span')).toHaveClass('badge-sm');

    rerender(<SelectBadge option={mockOption} onRemove={vi.fn()} size="lg" />);
    expect(screen.getByText('Test Label').closest('span')).toHaveClass('badge-md');
  });

  it('calls onRemove with the option value and stops propagation when clicked', () => {
    const onRemoveMock = vi.fn();
    render(<SelectBadge option={mockOption} onRemove={onRemoveMock} size="md" />);

    const button = screen.getByRole('button', { name: 'Remove Test Label' });

    // Create custom event to spy on stopPropagation
    const mockEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    vi.spyOn(mockEvent, 'stopPropagation');

    fireEvent(button, mockEvent);

    expect(onRemoveMock).toHaveBeenCalledWith('test-value');
    expect(mockEvent.stopPropagation).toHaveBeenCalled();
  });
});
