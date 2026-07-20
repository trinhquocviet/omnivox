import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Select } from '../Select';
import { Search } from 'lucide-react';

describe('Select Component', () => {
  const defaultOptions = [
    { value: 'apple', label: 'Apple', group: 'Fruits' },
    { value: 'banana', label: 'Banana', group: 'Fruits' },
    { value: 'carrot', label: 'Carrot', group: 'Vegetables' },
    { value: 'disabled-opt', label: 'Disabled', disabled: true },
  ];

  const defaultProps = {
    options: defaultOptions,
    value: undefined as any,
    onChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('requestAnimationFrame', (cb: any) => setTimeout(cb, 0));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('1. Rendering', () => {
    it('renders the combobox trigger with the default placeholder', () => {
      render(<Select {...defaultProps} />);
      expect(screen.getByRole('combobox')).toBeInTheDocument();
      expect(screen.getByText('Select...')).toBeInTheDocument();
    });

    it('applies the corresponding CSS classes for size', () => {
      render(<Select {...defaultProps} size="sm" />);
      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveClass('min-h-8'); // From SIZE_CLASS map
    });

    it('renders the leading icon when provided', () => {
      const { container } = render(<Select {...defaultProps} icon={Search} />);
      const svg = container.querySelector('svg.left-3');
      expect(svg).toBeInTheDocument();
    });

    it('renders disabled state correctly', () => {
      render(<Select {...defaultProps} disabled={true} />);
      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveAttribute('tabindex', '-1');
      expect(trigger).toHaveClass('opacity-50', 'cursor-not-allowed');
    });
  });

  describe('2. Basic Interaction (Opening/Closing)', () => {
    it('opens the dropdown on click', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} />);
      const trigger = screen.getByRole('combobox');

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await user.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('closes the dropdown on click again', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} />);
      const trigger = screen.getByRole('combobox');

      await user.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      await user.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('focuses the search input when the dropdown opens', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} searchable={true} />);

      await user.click(screen.getByRole('combobox'));

      const searchInput = screen.getByPlaceholderText('Type to search...');
      await waitFor(() => {
        expect(searchInput).toHaveFocus();
      });
    });
  });

  describe('3. Keyboard Navigation', () => {
    it('opens the dropdown on Enter', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} />);
      const trigger = screen.getByRole('combobox');

      trigger.focus();
      await user.keyboard('{Enter}');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('navigates options with ArrowDown and ArrowUp', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} />);
      const trigger = screen.getByRole('combobox');

      trigger.focus();
      await user.keyboard('{Enter}'); // open
      await user.keyboard('{ArrowDown}'); // Select 'apple'

      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveClass('bg-primary/10');

      await user.keyboard('{ArrowDown}'); // Select 'banana'
      expect(options[1]).toHaveClass('bg-primary/10');

      await user.keyboard('{ArrowUp}'); // Select 'apple' again
      expect(options[0]).toHaveClass('bg-primary/10');
    });

    it('skips disabled options when navigating', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} />);
      const trigger = screen.getByRole('combobox');

      trigger.focus();
      await user.keyboard('{Enter}'); // open

      // Press arrow down 3 times to go to index 2 (Carrot).
      // Index 3 is Disabled.
      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');

      const options = screen.getAllByRole('option');
      expect(options[2]).toHaveClass('bg-primary/10'); // Carrot

      // Pressing down again should skip Disabled and remain at Carrot
      await user.keyboard('{ArrowDown}');
      expect(options[2]).toHaveClass('bg-primary/10');
    });

    it('closes the dropdown on Escape', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} />);
      const trigger = screen.getByRole('combobox');

      await user.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      await user.keyboard('{Escape}');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('4. Single Selection', () => {
    it('calls onChange and closes when selecting by click', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Select {...defaultProps} onChange={onChange} />);

      await user.click(screen.getByRole('combobox'));
      await user.click(screen.getByRole('option', { name: 'Apple' }));

      expect(onChange).toHaveBeenCalledWith('apple');
      expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    });

    it('calls onChange and closes when selecting by Enter', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Select {...defaultProps} onChange={onChange} />);
      const trigger = screen.getByRole('combobox');

      trigger.focus();
      await user.keyboard('{Enter}'); // Open
      await user.keyboard('{ArrowDown}'); // Highlight Apple
      await user.keyboard('{Enter}'); // Select Apple

      expect(onChange).toHaveBeenCalledWith('apple');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('5. Multiple Selection', () => {
    it('calls onChange with array and keeps dropdown open when clicking an option', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Select {...defaultProps} multiple={true} onChange={onChange} value={[]} />);
      const trigger = screen.getByRole('combobox');

      await user.click(trigger);
      await user.click(screen.getByRole('option', { name: 'Apple' }));

      expect(onChange).toHaveBeenCalledWith(['apple']);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('deselects an already selected option by clicking it again', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Select {...defaultProps} multiple={true} onChange={onChange} value={['apple']} />);

      await user.click(screen.getByRole('combobox'));
      await user.click(screen.getByRole('option', { name: 'Apple' }));

      expect(onChange).toHaveBeenCalledWith([]);
    });

    it('deselects an item when clicking its pill inside the trigger', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<Select {...defaultProps} multiple={true} onChange={onChange} value={['apple', 'banana']} />);

      const applePillRemoveBtn = screen.getByLabelText('Remove Apple');
      await user.click(applePillRemoveBtn);

      expect(onChange).toHaveBeenCalledWith(['banana']);
    });
  });

  describe('6. Searching', () => {
    it('filters the list of options based on label and group', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} searchable={true} />);

      await user.click(screen.getByRole('combobox'));

      const searchInput = screen.getByPlaceholderText('Type to search...');
      await user.type(searchInput, 'ban'); // Should match Banana

      // Debounce is 200ms
      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'Apple' })).not.toBeInTheDocument();
      }, { timeout: 1000 });
      expect(screen.getByRole('option', { name: 'Banana' })).toBeInTheDocument();
    });

    it('resets search term on close', async () => {
      const user = userEvent.setup();
      render(<Select {...defaultProps} searchable={true} />);
      const trigger = screen.getByRole('combobox');

      await user.click(trigger); // Open
      const searchInput = screen.getByPlaceholderText('Type to search...');
      await user.type(searchInput, 'ban');

      await waitFor(() => {
        expect(screen.queryByRole('option', { name: 'Apple' })).not.toBeInTheDocument();
      }, { timeout: 1000 });

      await user.keyboard('{Escape}'); // Close
      await user.click(trigger); // Re-open

      // Apple should be back
      await waitFor(() => {
        expect(screen.getByRole('option', { name: 'Apple' })).toBeInTheDocument();
      }, { timeout: 1000 });
    });
  });
});
