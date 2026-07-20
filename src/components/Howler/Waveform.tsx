import { useRef, useEffect, useCallback } from 'react';
import { Howl } from 'howler';
import { useAudioWaveform } from './useAudioWaveform';
import { formatTime } from '@/utils/timeFormat';

const hasRoundRect = typeof CanvasRenderingContext2D !== 'undefined' && typeof CanvasRenderingContext2D.prototype.roundRect === 'function';

export interface WaveformProps {
  url: string | null;
  howlInstance: Howl | null;
  duration: number;
  playing: boolean;
  onSeek: (time: number) => void;
  timeTextRef?: React.RefObject<HTMLSpanElement | null>;
  waveColor?: string;
  progressColor?: string;
  barWidth?: number;
  barGap?: number;
  barRadius?: number;
  cursorWidth?: number;
  cursorColor?: string;
  height?: number;
}

export function Waveform({
  url,
  howlInstance,
  duration,
  playing,
  onSeek,
  timeTextRef,
  waveColor = 'rgba(156, 163, 175, 0.4)',
  progressColor = '#4ea0ff',
  barWidth = 3,
  barGap = 2,
  barRadius = 0,
  cursorWidth = 0,
  cursorColor = '#ffffff',
  height = 60
}: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWidth = 800;
  const samples = Math.floor(canvasWidth / (barWidth + barGap));
  const { audioData } = useAudioWaveform(url, samples);
  const animationRef = useRef<number>(undefined);

  // Core drawing function (imperative, highly optimized)
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !audioData) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Get time directly from howler engine (0 state updates)
    const currentTime = howlInstance ? (howlInstance.seek() as number) : 0;
    const progress = duration > 0 ? currentTime / duration : 0;
    const progressX = progress * canvas.width;

    // Update the time display directly via DOM to bypass React render
    if (timeTextRef?.current) {
      timeTextRef.current.innerText = formatTime(currentTime);
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Helper to draw a batch of bars
    const drawBars = (startIndex: number, endIndex: number, color: string) => {
      if (startIndex > endIndex || startIndex >= audioData.length) return;

      ctx.fillStyle = color;
      ctx.beginPath();

      for (let i = startIndex; i <= endIndex && i < audioData.length; i++) {
        const val = audioData[i];
        if (val === undefined) continue;

        const x = i * (barWidth + barGap);
        const barHeight = Math.min(val * canvas.height * 6, canvas.height); // Amplitude scale
        const y = (canvas.height - barHeight) / 2;

        if (barRadius > 0) {
          if (hasRoundRect) {
            ctx.roundRect(x, y, barWidth, barHeight, barRadius);
          } else {
            ctx.rect(x, y, barWidth, barHeight);
          }
        } else {
          ctx.rect(x, y, barWidth, barHeight);
        }
      }
      ctx.fill();
    };

    // Calculate split point based on progress
    const splitIndex = Math.floor(progressX / (barWidth + barGap));

    // Draw played portion
    drawBars(0, splitIndex, progressColor);

    // Draw unplayed portion
    drawBars(splitIndex + 1, audioData.length - 1, waveColor);

    if (cursorWidth > 0 && progressX > 0) {
      ctx.fillStyle = cursorColor;
      ctx.fillRect(progressX - cursorWidth / 2, 0, cursorWidth, canvas.height);
    }
  }, [audioData, duration, howlInstance, timeTextRef, waveColor, progressColor, barWidth, barGap, barRadius, cursorWidth, cursorColor]);

  // Synchronize canvas drawing with playback via rAF
  useEffect(() => {
    if (playing) {
      const tick = () => {
        draw();
        animationRef.current = requestAnimationFrame(tick);
      };
      animationRef.current = requestAnimationFrame(tick);
    } else {
      draw(); // Draw once when paused/stopped
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [playing, draw]);

  // Initial draw when audioData is ready
  useEffect(() => {
    if (audioData) {
      draw();
    }
  }, [audioData, draw]);

  // Interaction handler
  const handleClick = (e: React.MouseEvent) => {
    if (!canvasRef.current || duration <= 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const clickedTime = (x / rect.width) * duration;
    onSeek(clickedTime);
    // Draw immediately to reflect the jump without waiting for next frame
    requestAnimationFrame(draw);
  };

  return (
    <div className="flex-1 relative" style={{ height: `${height}px` }}>
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={height}
        onClick={handleClick}
        className="w-full h-full cursor-pointer transition-opacity duration-200"
        style={{ opacity: audioData ? 1 : 0.5 }} // Fade in when loaded
      />
    </div>
  );
}
