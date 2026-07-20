/**
 * OmniVox — Create Audio Profile Page
 * Unit Tests (Vitest + React Testing Library)
 * ============================================
 * Run: npx vitest run
 * Install deps: npm install -D vitest @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';

// ---------------------------------------------------------------------------
// Import utilities + component (adjust path to match your project)
// ---------------------------------------------------------------------------
import { isValidWavFile, VALID_WAV_MIMES } from '../../_components/ReferenceAudio/fileUtils';
import { formatTime } from '../../_components/ReferenceAudio/timeUtils';
import { blobToWav, encodeWav, writeString } from '../../_components/ReferenceAudio/wavEncoder';
import { trimSilenceFromBlob } from '../../_components/ReferenceAudio/silenceDetection';
import toast from 'react-hot-toast/headless';

// We import the default export separately so mocks are set up first
// (dynamic import used in some tests below)

// ---------------------------------------------------------------------------
// Mock external dependencies
// ---------------------------------------------------------------------------


beforeEach(() => {
  if (!document.getElementById('header-actions')) {
    const div = document.createElement('div');
    div.id = 'header-actions';
    document.body.appendChild(div);
  }
});

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('react-hot-toast/headless', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('howler', () => ({
  Howl: vi.fn(() => ({
    playing: vi.fn(() => false),
    play: vi.fn(),
    pause: vi.fn(),
    seek: vi.fn(),
    mute: vi.fn(),
  })),
}));

vi.mock('@/data/languages', () => ({
  OMNIVOICE_LANGUAGES: [
    { id: 'en-US', name: 'English (US)' },
  ],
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

vi.mock('@pagesApp/profiles/_validations', () => ({
  validateProfileForm: vi.fn().mockReturnValue(true),
}));

// ---------------------------------------------------------------------------
// isValidWavFile
// ---------------------------------------------------------------------------

describe('isValidWavFile', () => {
  it('accepts audio/wav MIME type', () => {
    const file = new File(['data'], 'test.wav', { type: 'audio/wav' });
    expect(isValidWavFile(file)).toBe(true);
  });

  it('accepts audio/x-wav MIME type', () => {
    const file = new File(['data'], 'test.wav', { type: 'audio/x-wav' });
    expect(isValidWavFile(file)).toBe(true);
  });

  it('accepts audio/wave MIME type', () => {
    const file = new File(['data'], 'test.wav', { type: 'audio/wave' });
    expect(isValidWavFile(file)).toBe(true);
  });

  it('accepts file with .wav extension and empty MIME', () => {
    const file = new File(['data'], 'voice.wav', { type: '' });
    expect(isValidWavFile(file)).toBe(true);
  });

  it('accepts file with .WAV extension (uppercase)', () => {
    const file = new File(['data'], 'voice.WAV', { type: '' });
    expect(isValidWavFile(file)).toBe(true);
  });

  it('rejects .mp3 file', () => {
    const file = new File(['data'], 'audio.mp3', { type: 'audio/mpeg' });
    expect(isValidWavFile(file)).toBe(false);
  });

  it('rejects .ogg file', () => {
    const file = new File(['data'], 'audio.ogg', { type: 'audio/ogg' });
    expect(isValidWavFile(file)).toBe(false);
  });

  it('rejects .jpg file', () => {
    const file = new File(['data'], 'image.jpg', { type: 'image/jpeg' });
    expect(isValidWavFile(file)).toBe(false);
  });

  it('rejects .webm file', () => {
    const file = new File(['data'], 'audio.webm', { type: 'audio/webm' });
    expect(isValidWavFile(file)).toBe(false);
  });

  it('VALID_WAV_MIMES contains the three expected values', () => {
    expect(VALID_WAV_MIMES).toContain('audio/wav');
    expect(VALID_WAV_MIMES).toContain('audio/x-wav');
    expect(VALID_WAV_MIMES).toContain('audio/wave');
  });
});

// ---------------------------------------------------------------------------
// formatTime
// ---------------------------------------------------------------------------

describe('formatTime', () => {
  it('formats 0 seconds as 0:00', () => expect(formatTime(0)).toBe('0:00'));
  it('formats 9 seconds as 0:09', () => expect(formatTime(9)).toBe('0:09'));
  it('formats 10 seconds as 0:10', () => expect(formatTime(10)).toBe('0:10'));
  it('formats 59 seconds as 0:59', () => expect(formatTime(59)).toBe('0:59'));
  it('formats 60 seconds as 1:00', () => expect(formatTime(60)).toBe('1:00'));
  it('formats 90 seconds as 1:30', () => expect(formatTime(90)).toBe('1:30'));
  it('formats 125 seconds as 2:05', () => expect(formatTime(125)).toBe('2:05'));
  it('formats 3600 seconds as 60:00', () => expect(formatTime(3600)).toBe('60:00'));
  it('handles float input (floors)', () => expect(formatTime(9.9)).toBe('0:09'));
});

// ---------------------------------------------------------------------------
// writeString
// ---------------------------------------------------------------------------

describe('writeString', () => {
  it('writes ASCII string bytes into DataView at offset', () => {
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    writeString(view, 0, 'RIFF');
    expect(view.getUint8(0)).toBe(82); // 'R'
    expect(view.getUint8(1)).toBe(73); // 'I'
    expect(view.getUint8(2)).toBe(70); // 'F'
    expect(view.getUint8(3)).toBe(70); // 'F'
  });

  it('writes at non-zero offset without disturbing other bytes', () => {
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    writeString(view, 4, 'WAVE');
    expect(view.getUint8(0)).toBe(0);  // untouched
    expect(view.getUint8(4)).toBe(87); // 'W'
  });
});

// ---------------------------------------------------------------------------
// encodeWav
// ---------------------------------------------------------------------------

describe('encodeWav', () => {
  it('produces a buffer with RIFF header', () => {
    const samples = new Float32Array(44100);
    const buffer = encodeWav(samples, 1, 44100);
    const view = new DataView(buffer);
    const riff = String.fromCharCode(
      view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3),
    );
    expect(riff).toBe('RIFF');
  });

  it('produces a buffer with WAVE format marker', () => {
    const samples = new Float32Array(100);
    const buffer = encodeWav(samples, 1, 16000);
    const view = new DataView(buffer);
    const wave = String.fromCharCode(
      view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11),
    );
    expect(wave).toBe('WAVE');
  });

  it('encodes correct sample rate in header', () => {
    const samples = new Float32Array(100);
    const buffer = encodeWav(samples, 1, 22050);
    const view = new DataView(buffer);
    expect(view.getUint32(24, true)).toBe(22050);
  });

  it('encodes correct channel count', () => {
    const samples = new Float32Array(200);
    const buffer = encodeWav(samples, 2, 44100);
    const view = new DataView(buffer);
    expect(view.getUint16(22, true)).toBe(2);
  });

  it('total buffer size = 44 + samples.length * 2', () => {
    const samples = new Float32Array(1000);
    const buffer = encodeWav(samples, 1, 44100);
    expect(buffer.byteLength).toBe(44 + 1000 * 2);
  });

  it('PCM audio format = 1 (linear)', () => {
    const samples = new Float32Array(10);
    const buffer = encodeWav(samples, 1, 44100);
    const view = new DataView(buffer);
    expect(view.getUint16(20, true)).toBe(1);
  });

  it('bits per sample = 16', () => {
    const samples = new Float32Array(10);
    const buffer = encodeWav(samples, 1, 44100);
    const view = new DataView(buffer);
    expect(view.getUint16(34, true)).toBe(16);
  });

  it('clamps +1.5 sample to max positive int16', () => {
    const samples = new Float32Array([1.5]);
    const buffer = encodeWav(samples, 1, 44100);
    const view = new DataView(buffer);
    const sample = view.getInt16(44, true);
    expect(sample).toBe(0x7fff);
  });

  it('clamps -2.0 sample to min negative int16', () => {
    const samples = new Float32Array([-2.0]);
    const buffer = encodeWav(samples, 1, 44100);
    const view = new DataView(buffer);
    const sample = view.getInt16(44, true);
    expect(sample).toBe(-0x8000);
  });
});

// ---------------------------------------------------------------------------
// NewProfilePage — Component render tests
// ---------------------------------------------------------------------------

// Lazy import to ensure mocks are applied
const getComponent = async () => {
  const { default: NewProfilePage } = await import('../+Page');
  return NewProfilePage;
};

describe('NewProfilePage — render', () => {
  it('renders Profile Name input with correct placeholder', async () => {
    const NewProfilePage = await getComponent();
    render(<NewProfilePage />);
    expect(screen.getByPlaceholderText(/studio narrator/i)).toBeInTheDocument();
  });



  it('renders Reference Text textarea', async () => {
    const NewProfilePage = await getComponent();
    render(<NewProfilePage />);
    expect(
      screen.getByPlaceholderText(/type or paste the exact words/i),
    ).toBeInTheDocument();
  });

  it('renders Instruct Style input', async () => {
    const NewProfilePage = await getComponent();
    render(<NewProfilePage />);
    expect(
      screen.getByText(/female, low pitch/i),
    ).toBeInTheDocument();
  });

  it('renders Language dropdown', async () => {
    const NewProfilePage = await getComponent();
    render(<NewProfilePage />);
    expect(screen.getByText('Auto Detect')).toBeInTheDocument();
  });

  it('renders Default Engine dropdown', async () => {
    const NewProfilePage = await getComponent();
    render(<NewProfilePage />);
    expect(screen.getByText(/omnivox v2/i)).toBeInTheDocument();
  });

});
describe('NewProfilePage — file upload validation', () => {
  it('shows error toast on non-WAV file upload', async () => {
    vi.mocked(toast.error).mockClear();

    const user = userEvent.setup();
    const NewProfilePage = await getComponent();
    render(<NewProfilePage />);

    // The hidden file input inside the label
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const mp3 = new File(['audio-data'], 'audio.mp3', { type: 'audio/mpeg' });

    fireEvent.change(input, { target: { files: [mp3] } });

    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/wav/i));
  });
});


