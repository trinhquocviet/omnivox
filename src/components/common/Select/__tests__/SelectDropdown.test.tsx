import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SelectDropdown } from '../SelectDropdown';
import type { SelectOption } from '../types';

describe('SelectDropdown', () => {
  const defaultProps = {
    isOpen: true,
    filteredOptions: [
      { label: 'Option 1', value: '1' },
      { label: 'Option 2', value: '2' },
    ] as SelectOption[],
    highlightedIndex: -1,
    isSelected: vi.fn(),
    onSelect: vi.fn(),
    onHighlight: vi.fn(),
    instanceId: 'test-select',
    multiple: false,
    searchable: false,
    searchTerm: '',
    onSearchChange: vi.fn(),
    inputRef: { current: null },
    interactionType: { current: 'mouse' as const },
  };

  it('returns null when isOpen is false', () => {
    const { container } = render(<SelectDropdown {...defaultProps} isOpen={false} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders searchable input when searchable is true', () => {
    render(<SelectDropdown {...defaultProps} searchable={true} />);
    expect(screen.getByPlaceholderText('Type to search...')).toBeInTheDocument();
  });

  it('calls onSearchChange when typing in search input', () => {
    const onSearchChangeMock = vi.fn();
    render(<SelectDropdown {...defaultProps} searchable={true} onSearchChange={onSearchChangeMock} />);

    const input = screen.getByPlaceholderText('Type to search...');
    fireEvent.change(input, { target: { value: 'abc' } });

    expect(onSearchChangeMock).toHaveBeenCalledWith('abc');
  });

  it('does not render searchable input when searchable is false', () => {
    render(<SelectDropdown {...defaultProps} searchable={false} />);
    expect(screen.queryByPlaceholderText('Type to search...')).not.toBeInTheDocument();
  });

  it('displays "No options found" when filteredOptions is empty', () => {
    render(<SelectDropdown {...defaultProps} filteredOptions={[]} />);
    expect(screen.getByText('No options found')).toBeInTheDocument();
  });

  it('renders group headers correctly', () => {
    const groupedOptions = [
      { label: 'A1', value: 'a1', group: 'Group A' },
      { label: 'A2', value: 'a2', group: 'Group A' },
      { label: 'B1', value: 'b1', group: 'Group B' },
    ];
    render(<SelectDropdown {...defaultProps} filteredOptions={groupedOptions} />);

    expect(screen.getByText('Group A')).toBeInTheDocument();
    expect(screen.getByText('Group B')).toBeInTheDocument();
  });

  it('updates interaction type to mouse and calls onHighlight on mouse enter', () => {
    const onHighlightMock = vi.fn();
    const interactionType = { current: 'keyboard' as const };

    render(
      <SelectDropdown
        {...defaultProps}
        onHighlight={onHighlightMock}
        interactionType={interactionType}
      />
    );

    const option1 = screen.getByText('Option 1');
    fireEvent.mouseEnter(option1);

    expect(interactionType.current).toBe('mouse');
    expect(onHighlightMock).toHaveBeenCalledWith(0);
  });

  it('prevents default behavior on mouse down on container to prevent focus loss', () => {
    render(<SelectDropdown {...defaultProps} />);
    const listbox = screen.getByRole('listbox');
    const container = listbox.parentElement!;

    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    vi.spyOn(event, 'preventDefault');

    fireEvent(container, event);
    expect(event.preventDefault).toHaveBeenCalled();
  });

  it('does not prevent default behavior when mouse down is on the input', () => {
    render(<SelectDropdown {...defaultProps} searchable={true} />);
    const input = screen.getByPlaceholderText('Type to search...');

    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    vi.spyOn(event, 'preventDefault');

    fireEvent(input, event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});
