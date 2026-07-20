// components/AudioEditor/TimeRuler.tsx
import React, { useMemo, useRef } from 'react';
import { getTickInterval, formatTime } from '@/utils/timeFormat';

interface TimeRulerProps {
  duration: number;
  pixelsPerSecond: number;
  onSeek: (time: number) => void;
  scrollLeft: number;
  width: number;
}

export const TimeRuler = React.memo(function TimeRuler({ duration, pixelsPerSecond, onSeek, scrollLeft, width }: TimeRulerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tickInterval = useMemo(() => getTickInterval(pixelsPerSecond), [pixelsPerSecond]);

  // Compute ticks visible in the current viewport
  const ticks = useMemo(() => {
    const totalDuration = width / pixelsPerSecond;
    const result: { time: number; major: boolean }[] = [];

    for (let t = 0; t <= totalDuration; t += tickInterval / 4) {
      const roundedT = Math.round(t * 1000) / 1000;
      const isMajor = Math.abs(roundedT % tickInterval) < 0.001;
      result.push({ time: roundedT, major: isMajor });
    }
    return result;
  }, [width, pixelsPerSecond, tickInterval]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = Math.max(0, x / pixelsPerSecond);
    onSeek(time);
  };

  return (
    <div
      ref={containerRef}
      className="relative h-8 bg-base-200 border-b border-base-300 cursor-pointer select-none overflow-hidden"
      style={{ width }}
      onClick={handleClick}
      role="presentation"
    >
      {ticks.map(({ time, major }) => {
        const x = time * pixelsPerSecond;
        return (
          <div
            key={time}
            data-tick={major ? 'major' : 'minor'}
            className="absolute top-0 flex flex-col items-center"
            style={{ left: x, transform: 'translateX(-50%)' }}
          >
            {/* Tick mark */}
            <div
              className={major ? 'w-px bg-base-content/40' : 'w-px bg-base-content/20'}
              style={{ height: major ? '12px' : '6px', marginTop: major ? '0' : '6px' }}
            />
            {/* Time label — only on major ticks */}
            {major && time > 0 && (
              <span className="text-[10px] text-base-content/50 leading-none mt-0.5 whitespace-nowrap">
                {formatTime(time)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
});
