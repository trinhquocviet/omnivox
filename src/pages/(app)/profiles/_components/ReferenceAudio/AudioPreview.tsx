import { useState, useEffect, useRef } from 'react';
import { Play, Pause, X } from 'lucide-react';
import { detectSilence } from './silenceDetection';
import { useHowler, Waveform } from '@/components/Howler';

interface AudioPreviewProps {
  audioUrl: string | null;
  audioBlob: Blob | null;
  audioFileName: string;
  onClear: () => void;
}

export function AudioPreview({
  audioUrl,
  audioBlob,
  audioFileName,
  onClear,
}: AudioPreviewProps) {
  const { playing, duration, howlInstance, seek } = useHowler(audioUrl);
  const timeTextRef = useRef<HTMLSpanElement>(null);

  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [hasSilence, setHasSilence] = useState(false);

  useEffect(() => {
    if (!audioBlob) return;

    let isSubscribed = true;

    const analyzeSilence = async () => {
      let audioCtx: AudioContext | null = null;
      try {
        audioCtx = new window.AudioContext();
        const arrayBuffer = await audioBlob.arrayBuffer();
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        audioCtx.close();

        if (!isSubscribed) return;

        const result = detectSilence(audioBuffer);
        if (result.hasSilence) {
          setHasSilence(true);
          setTrimStart(result.trimStart);
          // Default trimEnd to duration if not provided or valid
          setTrimEnd(result.trimEnd || audioBuffer.duration);
        } else {
          setHasSilence(false);
          setTrimStart(0);
          setTrimEnd(audioBuffer.duration);
        }
      } catch (err) {
        console.error('Failed to detect silence for preview', err);
      } finally {
        if (audioCtx) {
          await audioCtx.close();
        }
      }
    };

    analyzeSilence();

    return () => {
      isSubscribed = false;
    };
  }, [audioBlob]);

  const handleTogglePlay = () => {
    if (!howlInstance) return;
    if (!playing) {
      const currentTime = howlInstance.seek() as number;
      if (hasSilence) {
        if (currentTime < trimStart || currentTime >= trimEnd - 0.05) {
          howlInstance.seek(trimStart);
        }
      }
      howlInstance.play();
    } else {
      howlInstance.pause();
    }
  };

  useEffect(() => {
    if (!playing || !hasSilence || !howlInstance) return;

    let animationFrameId: number;
    const checkTime = () => {
      const currentTime = howlInstance.seek() as number;
      if (currentTime >= trimEnd) {
        howlInstance.pause();
        howlInstance.seek(trimStart);
      } else {
        animationFrameId = requestAnimationFrame(checkTime);
      }
    };
    animationFrameId = requestAnimationFrame(checkTime);

    return () => cancelAnimationFrame(animationFrameId);
  }, [playing, hasSilence, trimStart, trimEnd, howlInstance]);

  return (
    <div className="border border-base-300 rounded-xl bg-base-200/40 p-4 space-y-3">
      {/* Waveform and Silence Regions */}
      <div className="relative w-full overflow-hidden rounded-md">
        <Waveform
          url={audioUrl}
          howlInstance={howlInstance}
          duration={duration}
          playing={playing}
          onSeek={seek}
          timeTextRef={timeTextRef}
        />

        {/* Silence Regions HTML Overlays */}
        {hasSilence && duration > 0 && (
          <>
            {trimStart > 0 && (
              <div
                className="absolute top-0 bottom-0 left-0 bg-gray-200 pointer-events-none z-10"
                style={{ width: `${(trimStart / duration) * 100}%` }}
              />
            )}
            {trimEnd < duration && (
              <div
                className="absolute top-0 bottom-0 right-0 bg-gray-200 pointer-events-none z-10"
                style={{ width: `${((duration - trimEnd) / duration) * 100}%` }}
              />
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between w-full text-xs text-base-content/60">
        <span ref={timeTextRef} className="tabular-nums">
          0:00
        </span>
        <span className="font-medium text-base-content truncate max-w-[80%] text-right">
          {audioFileName}
        </span>
      </div>

      <div className="flex items-center justify-center gap-4 mt-4">
        <button
          type="button"
          className="btn btn-circle btn-soft btn-primary"
          onClick={handleTogglePlay}
          title={playing ? 'Pause' : 'Play'}
        >
          {playing ? <Pause size={20} /> : <Play size={20} />}
        </button>

        <button
          type="button"
          className="btn btn-circle btn-soft bg-base-100 text-base-content border-none"
          onClick={onClear}
          title="Cancel"
        >
          <X size={20} />
        </button>
      </div>

      {/* Visual hint for users */}
      <p className="text-center text-xs text-base-content/40 mt-1">
        Silence that will be automatically removed
      </p>
    </div>
  );
}
