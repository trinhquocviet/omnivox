import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, X, Volume2, VolumeX } from 'lucide-react';
import { useAudioPlayer } from '../contexts/AudioPlayerContext';
import WaveSurfer from 'wavesurfer.js';

export function GlobalAudioPlayer() {
  const { isVisible, isPlaying, hidePlayer, togglePlay, play, pause } = useAudioPlayer();
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const wavesurfer = useRef<WaveSurfer | null>(null);

  // Keep a ref of isPlaying to use inside the wavesurfer ready event without triggering re-creation
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    if (!isVisible || !containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: '#9CA3AF',
      progressColor: '#4ea0ff',
      barWidth: 4,
      barGap: 2,
      barRadius: 10,
      cursorWidth: 2,
      height: 40,
      url: 'https://wavesurfer.xyz/wavesurfer-code/examples/audio/mono.mp3',
    });

    wavesurfer.current = ws;

    ws.on('ready', () => {
       setDuration(ws.getDuration());
       if (isPlayingRef.current) {
         ws.play();
       }
    });

    ws.on('audioprocess', () => {
       setCurrentTime(ws.getCurrentTime());
    });

    ws.on('seek', () => {
       setCurrentTime(ws.getCurrentTime());
    });
    
    ws.on('finish', () => {
       pause(); 
    });

    // Sync native events back to context in case user interacts natively
    ws.on('play', () => {
       play();
    });
    ws.on('pause', () => {
       pause();
    });

    return () => {
      ws.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible]);

  // Sync context play state down to wavesurfer
  useEffect(() => {
    if (!wavesurfer.current) return;
    
    // Only call wavesurfer methods if the state is actually out of sync
    const isWsPlaying = wavesurfer.current.isPlaying();
    if (isPlaying && !isWsPlaying) {
      wavesurfer.current.play();
    } else if (!isPlaying && isWsPlaying) {
      wavesurfer.current.pause();
    }
  }, [isPlaying]);

  // Sync mute state
  useEffect(() => {
    if (!wavesurfer.current) return;
    wavesurfer.current.setMuted(isMuted);
  }, [isMuted]);

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return '00:00';
    const m = Math.floor(timeInSeconds / 60);
    const s = Math.floor(timeInSeconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div 
      className={`
        absolute left-1/2 -translate-x-1/2 w-full max-w-5xl z-50 
        transition-all duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]
        ${isVisible ? 'bottom-6 opacity-100 visible translate-y-0' : 'bottom-0 opacity-0 invisible pointer-events-none translate-y-8'}
      `}
    >
      <div className="relative flex items-center gap-4 p-4 bg-base-200/70 backdrop-blur-[40px] border border-white/20 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.2)] rounded-[24px] mx-6">
        
        {/* Play/Pause Button */}
        <button 
          onClick={togglePlay}
          className="btn btn-circle btn-primary shadow-md transition-transform hover:scale-105"
        >
          {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-1" />}
        </button>

        {/* Audio Wave & Progress */}
        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <div className="flex items-center justify-between text-xs font-semibold text-base-content/80 tracking-wide px-1">
            <span>Generated Voice</span>
            <span className="tabular-nums opacity-70 font-medium">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
          
          <div className="w-full relative cursor-pointer h-10" ref={containerRef}>
             {/* Wavesurfer injects canvas here */}
          </div>
        </div>

        {/* Mute Button - Now a circle */}
        <button 
          onClick={() => setIsMuted(!isMuted)}
          className="btn btn-circle btn-ghost text-base-content/70 hover:text-base-content"
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>

        {/* Close Button - Same styles as sidebar collapse button */}
        <button 
          onClick={hidePlayer}
          className="btn btn-circle btn-sm h-7 w-7 min-h-0 bg-base-100 border-base-300 shadow-md text-base-content/70 hover:text-base-content absolute right-4 -top-3.5 z-40"
        >
          <X className="w-4 h-4" />
        </button>
        
      </div>
    </div>
  );
}
