import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ProfileForm } from '../ProfileForm';

// Mock the ReferenceAudio component since it has canvas/howler dependencies
vi.mock('../ReferenceAudio', () => ({
  default: () => <div data-testid="mock-reference-audio">Reference Audio Mock</div>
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

describe('ProfileForm', () => {
  const defaultProps = {
    id: 'test-form',
    formData: {
      name: 'Initial Name',
      language: 'auto',
      defaultEngine: 'omnivoice',
      instruct: '',
      refText: '',
    },
    onChange: vi.fn(),
    handleAudioChange: vi.fn(),
    onSubmit: vi.fn((e) => e.preventDefault()),
  };

  it('renders all fields correctly', () => {
    render(<ProfileForm {...defaultProps} />);

    // Assert Profile Name renders
    expect(screen.getByDisplayValue('Initial Name')).toBeInTheDocument();
    
    // Assert Language renders (Auto Detect)
    expect(screen.getByText('Auto Detect')).toBeInTheDocument();
    
    // Assert Default Engine renders
    expect(screen.getByText(/omnivox v2/i)).toBeInTheDocument();
    
    // Assert Reference Audio renders
    expect(screen.getByTestId('mock-reference-audio')).toBeInTheDocument();
    
    // Assert Reference Text renders
    expect(screen.getByPlaceholderText(/type or paste the exact words/i)).toBeInTheDocument();
  });

  it('calls onChange when typing in Profile Name input', async () => {
    const user = userEvent.setup();
    render(<ProfileForm {...defaultProps} formData={{ ...defaultProps.formData, name: '' }} />);

    const nameInput = screen.getByPlaceholderText(/e.g., studio narrator/i);
    await user.type(nameInput, 'A');

    expect(defaultProps.onChange).toHaveBeenCalledWith({ name: 'A' });
  });

  it('calls onChange when typing in Reference Text textarea', async () => {
    const user = userEvent.setup();
    render(<ProfileForm {...defaultProps} formData={{ ...defaultProps.formData, refText: '' }} />);

    const textInput = screen.getByPlaceholderText(/type or paste the exact words/i);
    await user.type(textInput, 'H');

    expect(defaultProps.onChange).toHaveBeenCalledWith({ refText: 'H' });
  });
});
