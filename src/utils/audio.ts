import { useAudioPlayerStore } from '@/stores/audioPlayerStore';

/** Play audio via the global audio player store */
export function playAudio(audioPath: string, label: string) {
  useAudioPlayerStore.getState().showPlayer(audioPath, label, { autoStart: true });
}
