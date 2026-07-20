import '@testing-library/jest-dom';
import { vi } from 'vitest';

// ─── Tauri IPC Mock ──────────────────────────────────────────────────
// Already aliased in vitest.config.ts, but provide a global fallback:
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
  convertFileSrc: vi.fn((path) => `asset://${path}`),
}));

// ─── Web Audio API ───────────────────────────────────────────────────
class MockAudioContext {
  currentTime = 0;
  state = 'running' as const;
  destination = {};
  sampleRate = 44100;
  async resume() {}
  async suspend() {}
  async close() {}
  createBufferSource() {
    return {
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      disconnect: vi.fn(),
    };
  }
  async decodeAudioData(_ab: ArrayBuffer) {
    return {
      length: 44100, numberOfChannels: 1, sampleRate: 44100, duration: 1,
      getChannelData: () => new Float32Array(44100).fill(0.5),
    };
  }
}

class MockOfflineAudioContext extends MockAudioContext {
  constructor(public channels: number, public length: number, public sampleRate: number) {
    super();
  }
  async startRendering() {
    return {
      length: this.length, numberOfChannels: this.channels,
      sampleRate: this.sampleRate, duration: this.length / this.sampleRate,
      getChannelData: () => new Float32Array(this.length).fill(0.3),
    };
  }
}

// @ts-ignore
global.AudioContext = MockAudioContext;
// @ts-ignore
global.OfflineAudioContext = MockOfflineAudioContext;

// ─── Browser APIs ────────────────────────────────────────────────────
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

global.ResizeObserver = class {
  callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }
  observe(target: Element) {
    this.callback([{ contentRect: { width: 800, height: 600 } } as any], this);
  }
  unobserve() {}
  disconnect() {}
};

// Mock fetch for blob URLs
global.fetch = vi.fn().mockResolvedValue({
  arrayBuffer: () => Promise.resolve(new ArrayBuffer(64)),
  ok: true,
}) as any;

global.requestAnimationFrame = vi.fn((cb) => { cb(0); return 0; });
global.cancelAnimationFrame = vi.fn();

// Mock scrollIntoView for JSDOM
HTMLElement.prototype.scrollIntoView = vi.fn();

// ─── Blob.arrayBuffer polyfill (jsdom) ───────────────────────────────
if (!Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function (): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(this);
    });
  };
}

// ─── Worker Mock ─────────────────────────────────────────────────────
class MockWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  postMessage(data: unknown) {
    // Simulate async waveform response
    setTimeout(() => {
      if (this.onmessage) {
        this.onmessage(new MessageEvent('message', {
          data: { id: (data as any).id, peaks: new Array(200).fill(0.5) },
        }));
      }
    }, 0);
  }
  terminate() {}
}
// @ts-ignore
global.Worker = MockWorker;

// ─── FileReader Mock for Blob.arrayBuffer polyfill ───────────────────
if (typeof FileReader === 'undefined') {
  class MockFileReader {
    result: ArrayBuffer | null = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    error: Error | null = null;
    readAsArrayBuffer(blob: Blob) {
      setTimeout(() => {
        const uint8 = new Uint8Array(0);
        this.result = uint8.buffer;
        this.onload?.();
      }, 0);
    }
  }
  // @ts-ignore
  global.FileReader = MockFileReader;
}
