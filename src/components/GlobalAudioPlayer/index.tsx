import { useState, useEffect } from 'react';
import clsx from 'clsx';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';
import { useAudioResource } from './useAudioResource';
import { PlayerWaveformCanvas } from './PlayerWaveformCanvas';
import { PlayerControls } from './PlayerControls';
import { useHowler } from '@/components/Howler';

export function GlobalAudioPlayer() {
  const { isVisible, isPlaying, audioUrl, title, hidePlayer, togglePlay: storeTogglePlay, pause: storePause } = useAudioPlayerStore();
  const [isMuted, setIsMuted] = useState(false);

  const resolvedUrl = useAudioResource(audioUrl);

  // Initialize our custom howler player
  const { playing, duration, howlInstance, togglePlay, seek } = useHowler(resolvedUrl, () => {
    storePause();
    hidePlayer();
  });

  // Sync store playing state with howler instance
  useEffect(() => {
    if (isPlaying !== playing && howlInstance) {
      if (isPlaying) {
        if (!howlInstance.playing()) {
          // If we reached the end, start from beginning
          if (howlInstance.seek() as number >= duration - 0.1) {
            howlInstance.seek(0);
          }
          howlInstance.play();
        }
      } else {
        if (howlInstance.playing()) {
          howlInstance.pause();
        }
      }
    }
  }, [isPlaying, playing, howlInstance, duration]);

  // Sync mute state
  useEffect(() => {
    if (!howlInstance) return;
    howlInstance.mute(isMuted);
  }, [isMuted, howlInstance]);

  return (
    <div
      className={clsx([
        'fixed left-1/2 -translate-x-1/2 w-[90%] md:w-[600px]',
        'bg-base-200/90 backdrop-blur-md rounded-[34px] shadow-xl border border-base-300',
        'p-3 flex items-center gap-4 z-50',
        'transition-all duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
        {
          'bottom-6 md:bottom-6 opacity-100 visible translate-y-0 hover:-translate-y-1': isVisible,
          '-bottom-20 opacity-0 invisible pointer-events-none translate-y-8': !isVisible,
        }
      ])}
    >
      <PlayerControls
        isPlaying={isPlaying}
        isMuted={isMuted}
        howlInstance={howlInstance}
        togglePlay={storeTogglePlay}
        hidePlayer={hidePlayer}
        setIsMuted={setIsMuted}
      >
        {/* Audio Info & Waveform */}
        <div className="flex-1 min-w-0">
          <p className="text-xs italic text-base-content/60 truncate">
            {title || 'Generated Audio Track'}
          </p>
          <PlayerWaveformCanvas
            url={resolvedUrl}
            howlInstance={howlInstance}
            duration={duration}
            playing={playing}
            onSeek={seek}
          />
        </div>
      </PlayerControls>
    </div>
  );
}
