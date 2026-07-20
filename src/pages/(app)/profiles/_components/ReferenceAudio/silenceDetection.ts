import { encodeWavFromBuffer } from './wavEncoder';

export interface SilenceDetectionResult {
  /** Seconds from the start where non-silent audio begins. */
  trimStart: number;
  /** Seconds from the start where non-silent audio ends. */
  trimEnd: number;
  /** True if either trimStart > 0 or trimEnd < duration. */
  hasSilence: boolean;
}

/**
 * Detects leading and trailing silence in an AudioBuffer using RMS energy
 * windowing. Returns the time range of the non-silent content.
 *
 * @param audioBuffer - Decoded audio to analyse
 * @param threshold   - RMS amplitude below which a window is considered silent (0–1, default 0.01)
 * @param windowSize  - Number of samples per RMS analysis window (default 256)
 */
export function detectSilence(
  audioBuffer: AudioBuffer,
  threshold: number = 0.01,
  windowSize: number = 2048,
): SilenceDetectionResult {
  const sampleRate = audioBuffer.sampleRate;
  const totalSamples = audioBuffer.length;
  const numChannels = audioBuffer.numberOfChannels;

  // Mix all channels down to a mono Float32Array for analysis
  const mono = new Float32Array(totalSamples);
  for (let ch = 0; ch < numChannels; ch++) {
    const channel = audioBuffer.getChannelData(ch);
    if (!channel) continue;
    for (let i = 0; i < totalSamples; i++) {
      mono[i] = (mono[i] ?? 0) + ((channel[i] ?? 0) / numChannels);
    }
  }

  const computeRms = (start: number): number => {
    let sum = 0;
    const end = Math.min(start + windowSize, totalSamples);
    const count = end - start;
    for (let i = start; i < end; i++) {
      const s = mono[i] ?? 0;
      sum += s * s;
    }
    return Math.sqrt(sum / count);
  };

  const windowCount = Math.ceil(totalSamples / windowSize);
  const rmsValues = new Float32Array(windowCount);
  
  let minRms = Infinity;
  let maxRms = 0;

  for (let w = 0; w < windowCount; w++) {
    const rms = computeRms(w * windowSize);
    rmsValues[w] = rms;
    if (rms < minRms) minRms = rms;
    if (rms > maxRms) maxRms = rms;
  }

  let dynamicThreshold = threshold;
  if (maxRms > 0.01) {
    // Dynamic threshold: noise floor + 5% of dynamic range (capped at 0.03 margin)
    const margin = Math.min((maxRms - minRms) * 0.05, 0.03);
    dynamicThreshold = minRms + Math.max(margin, 0.005);
  }

  // Scan forward to find first non-silent window
  let trimStartSample = 0;
  for (let w = 0; w < windowCount; w++) {
    if ((rmsValues[w] ?? 0) > dynamicThreshold) {
      trimStartSample = w * windowSize;
      break;
    }
    // If we exhausted the entire buffer forward, the file is all-silent
    if (w === windowCount - 1) {
      trimStartSample = 0;
    }
  }

  // Scan backward to find last non-silent window
  let trimEndSample = totalSamples;
  for (let w = windowCount - 1; w >= 0; w--) {
    if ((rmsValues[w] ?? 0) > dynamicThreshold) {
      trimEndSample = Math.min((w + 1) * windowSize, totalSamples);
      break;
    }
    // If we exhausted the entire buffer backward, the file is all-silent
    if (w === 0) {
      trimEndSample = totalSamples;
    }
  }

  const trimStart = trimStartSample / sampleRate;
  const trimEnd = trimEndSample / sampleRate;
  const duration = totalSamples / sampleRate;

  const hasSilence = trimStart > 0 || trimEnd < duration - 1 / sampleRate;

  return { trimStart, trimEnd, hasSilence };
}

/**
 * Slices an AudioBuffer to the given time range.
 *
 * @param audioBuffer - Source AudioBuffer
 * @param startSec    - Start time in seconds (inclusive)
 * @param endSec      - End time in seconds (exclusive)
 * @returns A new AudioBuffer containing only the requested slice
 */
export function sliceAudioBuffer(
  audioBuffer: AudioBuffer,
  startSec: number,
  endSec: number,
): AudioBuffer {
  const sampleRate = audioBuffer.sampleRate;
  const numChannels = audioBuffer.numberOfChannels;

  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = Math.min(audioBuffer.length, Math.ceil(endSec * sampleRate));
  const sliceLength = endSample - startSample;

  // Use OfflineAudioContext to create a correctly-typed AudioBuffer
  const offlineCtx = new window.OfflineAudioContext(numChannels, sliceLength, sampleRate);
  const slicedBuffer = offlineCtx.createBuffer(numChannels, sliceLength, sampleRate);

  for (let ch = 0; ch < numChannels; ch++) {
    const sourceData = audioBuffer.getChannelData(ch);
    const destData = slicedBuffer.getChannelData(ch);
    destData.set(sourceData.subarray(startSample, endSample));
  }

  return slicedBuffer;
}

/**
 * Automatically decodes, detects, and slices the silence from the given audio blob.
 * If no silence is found, returns the original blob.
 */
export async function trimSilenceFromBlob(blob: Blob): Promise<Blob> {
  const audioCtx = new window.AudioContext();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const { trimStart, trimEnd, hasSilence } = detectSilence(audioBuffer);
    
    if (hasSilence) {
      const sliced = sliceAudioBuffer(audioBuffer, trimStart, trimEnd);
      return encodeWavFromBuffer(sliced);
    }
    return blob;
  } finally {
    await audioCtx.close();
  }
}
