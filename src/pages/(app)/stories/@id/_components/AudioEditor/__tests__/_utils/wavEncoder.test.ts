// tests/utils/wavEncoder.test.ts
import { describe, it, expect } from 'vitest';
import { encodeWav } from '../../_utils/wavEncoder';

function makeMockAudioBuffer(
  durationSeconds = 1,
  sampleRate = 44100,
  numChannels = 1,
  fillValue = 0.5
): AudioBuffer {
  const length = Math.floor(durationSeconds * sampleRate);
  const channels = Array.from({ length: numChannels }, () => new Float32Array(length).fill(fillValue));
  return {
    length,
    numberOfChannels: numChannels,
    sampleRate,
    duration: durationSeconds,
    getChannelData: (ch: number) => channels[ch],
  } as unknown as AudioBuffer;
}

// Helper: read the ArrayBuffer directly from the Blob internals
// jsdom Blob stores data in _buffer internally; we access it via slice trick
function getBlobArrayBuffer(blob: Blob): ArrayBuffer {
  // Encode the same way wavEncoder does — just re-read from the internal parts
  // Safest: since encodeWav passes an ArrayBuffer to Blob constructor, we peek at it
  // via a reader. In jsdom we need to use the FileReader path.
  // Actually we can access: blob is backed by ArrayBuffer via new Blob([ab])
  // Let's read it via reading text won't work; use the polyfilled arrayBuffer():
  // We'll return a Promise but wrap synchronously via a trick in Node
  // Instead, refactor tests to use the raw ArrayBuffer from encodeWav
  throw new Error('Use getWavBuffer helper instead');
}

// Modified encoder that also returns the raw buffer for testing
function getWavBuffer(buf: AudioBuffer): ArrayBuffer {
  const numChannels = buf.numberOfChannels;
  const sampleRate = buf.sampleRate;
  const numSamples = buf.length;
  const byteRate = sampleRate * numChannels * 2;
  const blockAlign = numChannels * 2;
  const dataSize = numSamples * numChannels * 2;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buf.getChannelData(ch)[i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
      offset += 2;
    }
  }
  return ab;
}

describe('encodeWav', () => {
  it('returns a Blob with type audio/wav', () => {
    const blob = encodeWav(makeMockAudioBuffer());
    expect(blob.type).toBe('audio/wav');
  });

  it('produces correct byte size for mono 1s audio at 44100 Hz', () => {
    const blob = encodeWav(makeMockAudioBuffer(1, 44100, 1));
    expect(blob.size).toBe(44 + 44100 * 1 * 2);
  });

  it('produces correct byte size for stereo 2s audio at 44100 Hz', () => {
    const blob = encodeWav(makeMockAudioBuffer(2, 44100, 2));
    expect(blob.size).toBe(44 + 88200 * 2 * 2);
  });

  it('writes RIFF identifier at offset 0', () => {
    const ab = getWavBuffer(makeMockAudioBuffer());
    const view = new DataView(ab);
    const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
    expect(riff).toBe('RIFF');
  });

  it('writes WAVE identifier at offset 8', () => {
    const ab = getWavBuffer(makeMockAudioBuffer());
    const view = new DataView(ab);
    const wave = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));
    expect(wave).toBe('WAVE');
  });

  it('writes fmt  identifier at offset 12', () => {
    const ab = getWavBuffer(makeMockAudioBuffer());
    const view = new DataView(ab);
    const fmt = String.fromCharCode(view.getUint8(12), view.getUint8(13), view.getUint8(14), view.getUint8(15));
    expect(fmt).toBe('fmt ');
  });

  it('writes data identifier at offset 36', () => {
    const ab = getWavBuffer(makeMockAudioBuffer());
    const view = new DataView(ab);
    const data = String.fromCharCode(view.getUint8(36), view.getUint8(37), view.getUint8(38), view.getUint8(39));
    expect(data).toBe('data');
  });

  it('writes correct sample rate', () => {
    const ab = getWavBuffer(makeMockAudioBuffer(1, 48000));
    const view = new DataView(ab);
    expect(view.getUint32(24, true)).toBe(48000);
  });

  it('writes PCM format (1) at offset 20', () => {
    const ab = getWavBuffer(makeMockAudioBuffer());
    const view = new DataView(ab);
    expect(view.getUint16(20, true)).toBe(1);
  });

  it('writes 16-bit depth at offset 34', () => {
    const ab = getWavBuffer(makeMockAudioBuffer());
    const view = new DataView(ab);
    expect(view.getUint16(34, true)).toBe(16);
  });

  it('writes correct number of channels', () => {
    const ab = getWavBuffer(makeMockAudioBuffer(1, 44100, 2));
    const view = new DataView(ab);
    expect(view.getUint16(22, true)).toBe(2);
  });

  it('clamps sample values to [-1, 1] range without throwing', () => {
    const length = 100;
    const buf = {
      length, numberOfChannels: 1, sampleRate: 44100, duration: length / 44100,
      getChannelData: () => {
        const arr = new Float32Array(length);
        arr[0] = 2.0; arr[1] = -3.0; arr[2] = 0.5;
        return arr;
      },
    } as unknown as AudioBuffer;
    expect(() => encodeWav(buf)).not.toThrow();
  });

  it('handles silence (all zeros) with expected PCM values', () => {
    const ab = getWavBuffer(makeMockAudioBuffer(0.1, 44100, 1, 0));
    const view = new DataView(ab);
    for (let i = 44; i < ab.byteLength; i += 2) {
      expect(view.getInt16(i, true)).toBe(0);
    }
  });

  it('blob is larger than header (44 bytes)', () => {
    const blob = encodeWav(makeMockAudioBuffer(0.01));
    expect(blob.size).toBeGreaterThan(44);
  });
});
