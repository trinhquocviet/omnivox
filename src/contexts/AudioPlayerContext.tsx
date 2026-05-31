import React, { createContext, useContext, useState } from 'react';

interface AudioPlayerContextType {
  isVisible: boolean;
  isPlaying: boolean;
  showPlayer: () => void;
  hidePlayer: () => void;
  togglePlay: () => void;
  play: () => void;
  pause: () => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const [isVisible, setIsVisible] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const showPlayer = () => setIsVisible(true);
  const hidePlayer = () => {
    setIsVisible(false);
    setIsPlaying(false);
  };
  const togglePlay = () => setIsPlaying((prev) => !prev);
  const play = () => setIsPlaying(true);
  const pause = () => setIsPlaying(false);

  return (
    <AudioPlayerContext.Provider value={{ isVisible, isPlaying, showPlayer, hidePlayer, togglePlay, play, pause }}>
      {children}
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayer() {
  const context = useContext(AudioPlayerContext);
  if (context === undefined) {
    throw new Error('useAudioPlayer must be used within an AudioPlayerProvider');
  }
  return context;
}
