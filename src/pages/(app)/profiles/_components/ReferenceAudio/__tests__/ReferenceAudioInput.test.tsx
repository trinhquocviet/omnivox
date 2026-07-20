import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReferenceAudioInput } from '../ReferenceAudioInput';
import * as useAudioStateModule from '../useAudioState';
import * as useAudioRecorderModule from '../useAudioRecorder';

vi.mock('../useAudioState');
vi.mock('../useAudioRecorder');

// Mock child components to simplify testing
vi.mock('../AudioPreview', () => ({
  AudioPreview: ({ audioUrl, audioFileName, onClear }: any) => (
    <div data-testid="audio-preview">
      <span>{audioFileName}</span>
      <span>{audioUrl}</span>
      <button onClick={onClear}>Reset Audio</button>
    </div>
  ),
}));

vi.mock('../AudioUpload', () => ({
  AudioUpload: ({ onFileSelect }: any) => (
    <div data-testid="audio-upload">
      <button onClick={() => onFileSelect(new File([], 'test.wav'))}>Upload File</button>
    </div>
  ),
}));

vi.mock('../AudioRecord', () => ({
  AudioRecord: ({ isRecording, onStart, onStop }: any) => (
    <div data-testid="audio-record">
      {isRecording ? (
        <button onClick={onStop}>Stop Recording</button>
      ) : (
        <button onClick={onStart}>Start Recording</button>
      )}
    </div>
  ),
}));

describe('ReferenceAudioInput', () => {
  const mockOnAudioChange = vi.fn();
  
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAudioStateModule.useAudioState).mockReturnValue({
      audioBlob: null,
      audioUrl: null,
      audioFileName: '',
      clearAudio: vi.fn(),
      setAudio: vi.fn(),
      handleFileSelect: vi.fn(),
    });
    vi.mocked(useAudioRecorderModule.useAudioRecorder).mockReturnValue({
      isRecording: false,
      recordingTime: 0,
      startRecording: vi.fn(),
      stopRecording: vi.fn(),
    });
  });

  it('renders upload and record options when no audio is present', () => {
    render(<ReferenceAudioInput onAudioChange={mockOnAudioChange} />);
    expect(screen.getByTestId('audio-upload')).toBeInTheDocument();
    expect(screen.getByTestId('audio-record')).toBeInTheDocument();
    expect(screen.queryByTestId('audio-preview')).not.toBeInTheDocument();
  });

  it('renders audio preview when audioUrl is present', async () => {
    vi.mocked(useAudioStateModule.useAudioState).mockReturnValue({
      audioBlob: null,
      audioUrl: 'http://example.com/audio.wav',
      audioFileName: 'test.wav',
      clearAudio: vi.fn(),
      setAudio: vi.fn(),
      handleFileSelect: vi.fn(),
    });

    render(<ReferenceAudioInput onAudioChange={mockOnAudioChange} />);
    expect(await screen.findByTestId('audio-preview')).toBeInTheDocument();
    expect(screen.getByText('test.wav')).toBeInTheDocument();
    expect(screen.queryByTestId('audio-upload')).not.toBeInTheDocument();
  });

  it('passes initial values to useAudioState', () => {
    render(
      <ReferenceAudioInput
        onAudioChange={mockOnAudioChange}
        initialAudioUrl="http://test.com/1.wav"
        initialAudioFileName="1.wav"
      />
    );
    
    expect(useAudioStateModule.useAudioState).toHaveBeenCalledWith(
      mockOnAudioChange,
      'http://test.com/1.wav',
      '1.wav'
    );
  });
});
