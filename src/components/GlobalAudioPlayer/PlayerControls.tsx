import { ReactNode, memo } from 'react';
import { Play, Pause, X, Volume2, VolumeX } from 'lucide-react';
import { Howl } from 'howler';

interface PlayerControlsProps {
  isPlaying: boolean;
  isMuted: boolean;
  howlInstance: Howl | null;
  togglePlay: () => void;
  hidePlayer: () => void;
  setIsMuted: (muted: boolean) => void;
  children: ReactNode;
}

export const PlayerControls = memo(function PlayerControls({
  isPlaying,
  isMuted,
  howlInstance,
  togglePlay,
  hidePlayer,
  setIsMuted,
  children,
}: PlayerControlsProps) {
  return (
    <>
      {/* Icon Indicator (Left) */}
      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0">
        <button
          onClick={togglePlay}
          className="btn btn-primary btn-circle"
          title="Play/Pause"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>
      </div>

      {/* Audio Info & Waveform (Middle) */}
      {children}

      {/* Controls (Right) */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => setIsMuted(!isMuted)}
          className="w-8 h-8 rounded-full flex items-center justify-center text-base-content/50 hover:bg-base-300/50 hover:text-base-content transition-colors"
          title="Mute/Unmute"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          onClick={() => {
            if (howlInstance) {
              howlInstance.pause();
            }
            hidePlayer();
          }}
          className="w-8 h-8 rounded-full flex items-center justify-center text-base-content/50 hover:bg-error/20 hover:text-error transition-colors"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </>
  );
});
