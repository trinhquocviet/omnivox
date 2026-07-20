import { readAudioFile } from '@/commands/audio';

// Shared AudioContext
let audioContext: AudioContext | null = null;
export function getSharedAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioContext;
}

const arrayBufferCache = new Map<string, Promise<ArrayBuffer>>();
const audioBufferCache = new Map<string, Promise<AudioBuffer>>();
const peaksCache = new Map<string, Promise<number[]>>();

/**
 * Safely loads an array buffer from a URL or a local file path using Tauri's backend.
 * Caches the promise to avoid redundant network/disk I/O.
 */
export async function loadArrayBufferCached(url: string, seedBuffer?: ArrayBuffer): Promise<ArrayBuffer> {
  if (!arrayBufferCache.has(url)) {
    if (seedBuffer) {
      arrayBufferCache.set(url, Promise.resolve(seedBuffer));
    } else {
      arrayBufferCache.set(url, (async () => {
        if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('asset://')) {
          const response = await fetch(url);
          return await response.arrayBuffer();
        }
        const bytes = await readAudioFile(url);
        return new Uint8Array(bytes).buffer;
      })());
    }
  }
  return arrayBufferCache.get(url)!;
}

/**
 * Loads and decodes an audio buffer. Caches the decoded AudioBuffer.
 * This skips `decodeAudioData` (which is CPU intensive) on subsequent calls.
 */
export async function loadAudioBufferCached(url: string, seedBuffer?: ArrayBuffer): Promise<AudioBuffer> {
  if (!audioBufferCache.has(url)) {
    audioBufferCache.set(url, (async () => {
      const ab = await loadArrayBufferCached(url, seedBuffer);
      const ctx = getSharedAudioContext();
      // Must slice because decodeAudioData detaches the buffer
      return await ctx.decodeAudioData(ab.slice(0));
    })());
  }
  return audioBufferCache.get(url)!;
}

/**
 * Loads, decodes, and computes waveform peaks. Caches the peaks array.
 */
export async function loadPeaksCached(url: string, seedBuffer?: ArrayBuffer): Promise<number[]> {
  if (!peaksCache.has(url)) {
    peaksCache.set(url, (async () => {
      const decoded = await loadAudioBufferCached(url, seedBuffer);
      const channelData = decoded.getChannelData(0);
      const peakCount = 200;
      const peaks: number[] = [];
      const blockSize = Math.max(1, Math.floor(channelData.length / peakCount));
      
      for (let i = 0; i < peakCount; i++) {
        let max = 0;
        const start = i * blockSize;
        const end = Math.min(start + blockSize, channelData.length);
        for (let j = start; j < end; j++) {
          const v = Math.abs(channelData[j] ?? 0);
          if (v > max) max = v;
        }
        peaks.push(max);
      }
      return peaks;
    })());
  }
  return peaksCache.get(url)!;
}
