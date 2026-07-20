import { describe, it, expect, beforeEach } from 'vitest';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';

function resetStore() {
  useAudioPlayerStore.setState({
    isVisible: false,
    isPlaying: false,
    audioUrl: null,
    title: null,
    autoClose: false,
  });
}

describe('AudioPlayerStore', () => {
  beforeEach(resetStore);

  describe('showPlayer', () => {
    it('sets audioUrl, title, and isVisible', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'My Audio');
      const state = useAudioPlayerStore.getState();
      expect(state.audioUrl).toBe('blob:test');
      expect(state.title).toBe('My Audio');
      expect(state.isVisible).toBe(true);
      expect(state.autoClose).toBe(false);
    });

    it('auto-starts playback when option is set', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'Audio', { autoStart: true });
      expect(useAudioPlayerStore.getState().isPlaying).toBe(true);
    });

    it('sets autoClose when option is set', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'Audio', { autoClose: true });
      expect(useAudioPlayerStore.getState().autoClose).toBe(true);
    });

    it('does not auto-start by default', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'Audio');
      expect(useAudioPlayerStore.getState().isPlaying).toBe(false);
    });
  });

  describe('hidePlayer', () => {
    it('resets visibility and playback', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'Audio', { autoStart: true });
      useAudioPlayerStore.getState().hidePlayer();
      const state = useAudioPlayerStore.getState();
      expect(state.isVisible).toBe(false);
      expect(state.isPlaying).toBe(false);
      expect(state.autoClose).toBe(false);
    });
  });

  describe('togglePlay', () => {
    it('toggles isPlaying state', () => {
      expect(useAudioPlayerStore.getState().isPlaying).toBe(false);
      useAudioPlayerStore.getState().togglePlay();
      expect(useAudioPlayerStore.getState().isPlaying).toBe(true);
      useAudioPlayerStore.getState().togglePlay();
      expect(useAudioPlayerStore.getState().isPlaying).toBe(false);
    });
  });

  describe('play and pause', () => {
    it('play sets isPlaying to true', () => {
      useAudioPlayerStore.getState().play();
      expect(useAudioPlayerStore.getState().isPlaying).toBe(true);
    });

    it('pause sets isPlaying to false', () => {
      useAudioPlayerStore.getState().play();
      useAudioPlayerStore.getState().pause();
      expect(useAudioPlayerStore.getState().isPlaying).toBe(false);
    });
  });
});
