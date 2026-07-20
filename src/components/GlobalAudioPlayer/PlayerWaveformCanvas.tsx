import { useRef } from 'react';
import { Howl } from 'howler';
import { Waveform } from '@/components/Howler';
import { formatTime } from '@/utils/timeFormat';

interface PlayerWaveformCanvasProps {
  url: string | null;
  howlInstance: Howl | null;
  duration: number;
  playing: boolean;
  onSeek: (time: number) => void;
}

export function PlayerWaveformCanvas({ url, howlInstance, duration, playing, onSeek }: PlayerWaveformCanvasProps) {
  const timeRef = useRef<HTMLSpanElement>(null);

  return (
    <div className="flex items-center gap-2 mt-1">
      <span ref={timeRef} className="text-[10px] text-base-content/50 w-8 text-right font-mono tabular-nums">
        {formatTime(howlInstance ? (howlInstance.seek() as number) : 0)}
      </span>

      <Waveform
        url={url}
        howlInstance={howlInstance}
        duration={duration}
        playing={playing}
        onSeek={onSeek}
        timeTextRef={timeRef}
        height={30}
      />

      <span className="text-[10px] text-base-content/50 w-8 font-mono tabular-nums">
        {formatTime(duration)}
      </span>
    </div>
  );
}
