import { create } from 'zustand';

export interface ShowPlayerOptions {
  autoStart?: boolean;
  autoClose?: boolean;
}

interface AudioPlayerState {
  isVisible: boolean;
  isPlaying: boolean;
  audioUrl: string | null;
  title: string | null;
  autoClose: boolean;
  showPlayer: (audioUrl: string, title: string, options?: ShowPlayerOptions) => void;
  hidePlayer: () => void;
  togglePlay: () => void;
  play: () => void;
  pause: () => void;
}

export const useAudioPlayerStore = create<AudioPlayerState>((set) => ({
  isVisible: false,
  isPlaying: false,
  audioUrl: null,
  title: null,
  autoClose: false,

  showPlayer: (url, newTitle, options) => set(() => ({
    audioUrl: url,
    title: newTitle,
    autoClose: options?.autoClose ?? false,
    isVisible: true,
    ...(options?.autoStart ? { isPlaying: true } : {})
  })),

  hidePlayer: () => set({
    isVisible: false,
    isPlaying: false,
    autoClose: false,
  }),

  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
}));
