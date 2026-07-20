// components/AudioEditor/WaveformCanvas.tsx
import React, { useEffect, useRef } from 'react';
import { useWaveformData } from './_hooks';

interface WaveformCanvasProps {
  clipId: string;
  url: string;
  arrayBuffer?: ArrayBuffer | undefined;
  width: number;
  height: number;
  trimStart: number;
  trimEnd: number;
  sourceDuration: number;
}

export const WaveformCanvas = React.memo(function WaveformCanvas({
  clipId, url, arrayBuffer, width, height,
  trimStart, trimEnd, sourceDuration,
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { peaks, loading } = useWaveformData(clipId, url, arrayBuffer);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || peaks.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    // Compute which portion of peaks to show based on trim
    const visibleRatio = (sourceDuration - trimStart - trimEnd) / sourceDuration;
    const startRatio = trimStart / sourceDuration;

    const startPeak = Math.floor(startRatio * peaks.length);
    const endPeak = Math.floor((startRatio + visibleRatio) * peaks.length);
    const visiblePeaks = peaks.slice(startPeak, endPeak);

    if (visiblePeaks.length === 0) return;

    // Match GlobalAudioPlayer styling
    const barWidth = 4;
    const barGap = 2;
    const totalBarWidth = barWidth + barGap;
    const numBars = Math.max(1, Math.floor(width / totalBarWidth));

    // Resample visible peaks down to the number of bars we can fit
    const resampled = [];
    const step = visiblePeaks.length / numBars;
    for (let i = 0; i < numBars; i++) {
      const start = Math.floor(i * step);
      const end = Math.floor((i + 1) * step);
      let max = 0;
      for (let j = start; j < end && j < visiblePeaks.length; j++) {
        const val = visiblePeaks[j];
        if (val !== undefined && val > max) max = val;
      }
      resampled.push(max);
    }

    const midY = height / 2;
    const maxAmplitude = midY * 0.85;

    // Draw waveform bars (using waveColor from GlobalAudioPlayer)
    ctx.fillStyle = 'rgba(156, 163, 175, 0.4)';

    resampled.forEach((peak, i) => {
      const x = i * totalBarWidth;
      const barHeight = Math.max(2, peak * maxAmplitude);

      const y = midY - barHeight;
      const h = barHeight * 2;
      const radius = barWidth / 2;

      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barWidth, h, radius);
      } else {
        // Fallback for older browsers
        ctx.rect(x, y, barWidth, h);
      }
      ctx.fill();
    });
  }, [peaks, width, height, trimStart, trimEnd, sourceDuration]);

  if (loading) {
    return (
      <div
        className="w-full h-full flex items-center justify-center bg-base-200/30 animate-pulse"
        style={{ width, height }}
      >
        <span className="text-[9px] text-base-content/30 uppercase tracking-wide">Loading…</span>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height, display: 'block' }}
      className="pointer-events-none"
    />
  );
});
