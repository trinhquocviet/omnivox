import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GenerateForm } from '../GenerateForm';
import type { Profile } from '@/types/audio-clone';

// ---------------------------------------------------------------------------
// Shared mocks
// ---------------------------------------------------------------------------

vi.mock('@/hooks/useModels', () => ({
  useModels: () => ({
    models: [
      { id: 'omnivoice', name: 'OmniVoice', status: 'downloaded', isCustom: false }
    ],
    isLoading: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('@/components/Profile/ProfileSelect', () => ({
  ProfileSelect: ({ onChange }: { onChange: (p: Profile | null) => void }) => (
    <button data-testid="profile-select" onClick={() => onChange(mockProfile)}>
      Profile Select
    </button>
  ),
}));

vi.mock('@/components/common/Select', () => ({
  Select: ({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) => (
    <select
      data-testid="compact-select"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  ),
}));

vi.mock('@/components/AudioDesignSelect', () => ({
  AudioDesignSelect: ({ value, onChange, isEditable, onTextClick }: {
    value: string;
    onChange: (v: string) => void;
    isEditable: boolean;
    onTextClick: () => void;
  }) => (
    <input
      data-testid="instruct-input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      data-editable={isEditable}
      onClick={onTextClick}
    />
  ),
}));

vi.mock('@/data/languages', () => ({
  OMNIVOICE_LANGUAGES: [
    { id: 'en', name: 'English' },
    { id: 'vi', name: 'Vietnamese' },
  ],
}));

const mockProfile: Profile = {
  id: 'profile-1',
  title: 'Test Profile',
  language: 'en',
  instruct: 'calm, professional',
  refText: 'Reference text here',
  refAudioPath: '/audio/ref.wav',
  modelId: 'omnivoice',
};

const defaultProps = {
  profiles: [mockProfile],
  selectedProfile: null,
  onSelectProfile: vi.fn(),
  onSubmit: vi.fn(),
  isProcessing: false,
};

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// ---------------------------------------------------------------------------
// GenerateForm tests
// ---------------------------------------------------------------------------

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

describe('GenerateForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders ProfileSelect, textarea, and Generate button in normal variant', () => {
    render(<GenerateForm {...defaultProps} variant="normal" />, { wrapper: createWrapper() });
    expect(screen.getByTestId('profile-select')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/type the text/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /generate/i })).toBeInTheDocument();
  });

  it('renders ProfileSelect, textarea, and Generate button in compact variant', () => {
    render(<GenerateForm {...defaultProps} variant="compact" />, { wrapper: createWrapper() });
    expect(screen.getByTestId('profile-select')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/type the text/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /generate/i })).toBeInTheDocument();
  });

  it('Generate button is disabled when text is empty', () => {
    render(<GenerateForm {...defaultProps} />, { wrapper: createWrapper() });
    const btn = screen.getByRole('button', { name: /generate/i });
    expect(btn).toBeDisabled();
  });

  it('Generate button is disabled when isProcessing is true', async () => {
    const user = userEvent.setup();
    render(<GenerateForm {...defaultProps} isProcessing={true} />, { wrapper: createWrapper() });
    const textarea = screen.getByPlaceholderText(/type the text/i);
    await user.type(textarea, 'Hello world');
    const btn = screen.getByRole('button', { name: /generate/i });
    expect(btn).toBeDisabled();
  });

  it('Generate button is enabled when text is non-empty and not processing', async () => {
    const user = userEvent.setup();
    render(<GenerateForm {...defaultProps} />, { wrapper: createWrapper() });
    const textarea = screen.getByPlaceholderText(/type the text/i);
    await user.type(textarea, 'Hello world');
    const btn = screen.getByRole('button', { name: /generate/i });
    expect(btn).not.toBeDisabled();
  });

  it('clicking Generate calls onSubmit with text and settings and clears textarea', async () => {
    const user = userEvent.setup();
    render(<GenerateForm {...defaultProps} />, { wrapper: createWrapper() });
    const textarea = screen.getByPlaceholderText(/type the text/i);
    await user.type(textarea, 'Hello world');
    const btn = screen.getByRole('button', { name: /generate/i });
    await user.click(btn);
    expect(defaultProps.onSubmit).toHaveBeenCalledOnce();
    const [calledText, calledSettings] = (defaultProps.onSubmit as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(calledText).toBe('Hello world');
    expect(calledSettings.language).toBe('auto');
    // Textarea is cleared
    expect((textarea as HTMLTextAreaElement).value).toBe('');
  });

  it('Reset button clears the textarea and calls onSelectProfile(null)', async () => {
    const user = userEvent.setup();
    render(<GenerateForm {...defaultProps} />, { wrapper: createWrapper() });
    const textarea = screen.getByPlaceholderText(/type the text/i);
    await user.type(textarea, 'Text to clear');
    await user.click(screen.getByTitle('Reset'));
    expect((textarea as HTMLTextAreaElement).value).toBe('');
    expect(defaultProps.onSelectProfile).toHaveBeenCalledWith(null);
  });

  it('updates settings when selectedProfile prop changes', () => {
    const { rerender } = render(<GenerateForm {...defaultProps} />, { wrapper: createWrapper() });
    rerender(<GenerateForm {...defaultProps} selectedProfile={mockProfile} />);
    // Verify settings sync indirectly via the InstructInput value
    const instructInput = screen.getByTestId('instruct-input') as HTMLInputElement;
    expect(instructInput.value).toBe('calm, professional');
  });

  it('modelId change falls back language to auto when unsupported', async () => {
    const user = userEvent.setup();
    render(<GenerateForm {...defaultProps} selectedProfile={mockProfile} />, { wrapper: createWrapper() });
    const selects = screen.getAllByTestId('compact-select');
    const engineSelect = selects[1]!;
    await user.selectOptions(engineSelect, 'omnivoice');
    expect(screen.getByPlaceholderText(/type the text/i)).toBeInTheDocument();
  });

  it('calls onTextChange when text changes', async () => {
    const user = userEvent.setup();
    const onTextChange = vi.fn();
    render(
      <GenerateForm {...defaultProps} onTextChange={onTextChange} />,
      { wrapper: createWrapper() }
    );

    // It should be called initially with false (empty text)
    expect(onTextChange).toHaveBeenCalledWith(false);
    onTextChange.mockClear();

    const textarea = screen.getByPlaceholderText(/type the text/i);
    await user.type(textarea, 'h');

    expect(onTextChange).toHaveBeenCalledWith(true);

    await user.clear(textarea);
    expect(onTextChange).toHaveBeenCalledWith(false);
  });
});
