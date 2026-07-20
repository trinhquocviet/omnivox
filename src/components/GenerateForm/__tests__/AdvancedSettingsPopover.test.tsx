import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdvancedSettingsPopover } from '../NormalVariant/AdvancedSettingsPopover';
import type { GenerationSettings } from '@/types/audio-clone';

describe('AdvancedSettingsPopover', () => {
  const defaultSettings: GenerationSettings = {
    language: 'auto',
    instruct: '',
    refText: '',
    refAudioPath: '',
    modelId: 'omnivoice',
    inferenceSteps: 32,
    guidanceScale: 2.0,
    speed: 1.0,
    duration: null,
    denoise: true,
    preprocessPrompt: true,
    postprocessOutput: true,
  };

  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    settings: defaultSettings,
    onChange: vi.fn(),
    triggerRef: { current: document.createElement('button') } as React.RefObject<HTMLButtonElement>,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly when open', () => {
    render(<AdvancedSettingsPopover {...defaultProps} />);
    expect(screen.getByText('Advanced Settings')).toBeInTheDocument();
    expect(screen.getByText('Speed')).toBeInTheDocument();
    expect(screen.getByText('Denoise Audio')).toBeInTheDocument();
  });

  it('calls onChange with speed when speed slider changes', () => {
    render(<AdvancedSettingsPopover {...defaultProps} />);
    
    const sliders = screen.getAllByRole('slider');
    const speedSlider = sliders[0]!;
    
    fireEvent.change(speedSlider, { target: { value: '1.2' } });
    expect(defaultProps.onChange).toHaveBeenCalledWith({ speed: 1.2 });
  });

  it('calls onChange with duration when duration input changes', async () => {
    const user = userEvent.setup();
    render(<AdvancedSettingsPopover {...defaultProps} />);
    
    const durationInput = screen.getByPlaceholderText('Auto');
    await user.type(durationInput, '5');
    
    expect(defaultProps.onChange).toHaveBeenCalledWith({ duration: 5 });
  });

  it('calls onChange with duration null when input is cleared', async () => {
    const user = userEvent.setup();
    render(<AdvancedSettingsPopover {...defaultProps} settings={{ ...defaultSettings, duration: 5 }} />);
    
    const durationInput = screen.getByDisplayValue('5');
    await user.clear(durationInput);
    
    expect(defaultProps.onChange).toHaveBeenCalledWith({ duration: null });
  });

  it('calls onChange with denoise when denoise toggle is clicked', async () => {
    const user = userEvent.setup();
    render(<AdvancedSettingsPopover {...defaultProps} />);
    
    const checkboxes = screen.getAllByRole('checkbox');
    const denoiseToggle = checkboxes[0]!;
    
    await user.click(denoiseToggle);
    expect(defaultProps.onChange).toHaveBeenCalledWith({ denoise: false });
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdvancedSettingsPopover {...defaultProps} />);
    
    const closeBtn = screen.getByLabelText('Close settings');
    await user.click(closeBtn);
    expect(defaultProps.onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when clicking outside', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <button data-testid="outside">Outside</button>
        <AdvancedSettingsPopover {...defaultProps} />
      </div>
    );
    
    const outside = screen.getByTestId('outside');
    await user.click(outside);
    expect(defaultProps.onClose).toHaveBeenCalledOnce();
  });
});
