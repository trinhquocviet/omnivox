import { useState, useEffect, useRef, useCallback } from 'react';
import { Howl, Howler } from 'howler';

// Increase the HTML5 audio pool size to prevent exhaustion when many players are mounted
Howler.html5PoolSize = 100;

export interface UseHowlerReturn {
  playing: boolean;
  duration: number;
  howlInstance: Howl | null;
  togglePlay: () => void;
  seek: (time: number) => void;
}

export function useHowler(url: string | null, onEnd?: () => void): UseHowlerReturn {
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const howlRef = useRef<Howl | null>(null);

  useEffect(() => {
    if (!url) return;
    
    const howl = new Howl({
      src: [url],
      format: ['webm', 'wav', 'mp3', 'm4a', 'ogg', 'aac'],
      html5: true, // Prevents full file download before playing
      onload: () => setDuration(howl.duration()),
      onplay: () => setPlaying(true),
      onpause: () => setPlaying(false),
      onend: () => {
        setPlaying(false);
        onEnd?.();
      },
      onstop: () => setPlaying(false)
    });
    
    howlRef.current = howl;

    return () => {
      howl.unload();
      howlRef.current = null;
    };
  }, [url]);

  const togglePlay = useCallback(() => {
    if (!howlRef.current) return;
    howlRef.current.playing() ? howlRef.current.pause() : howlRef.current.play();
  }, []);

  const seek = useCallback((time: number) => {
    if (!howlRef.current) return;
    howlRef.current.seek(time);
  }, []);

  return { playing, duration, togglePlay, seek, howlInstance: howlRef.current };
}
