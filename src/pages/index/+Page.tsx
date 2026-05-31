import React from 'react';
import { useAudioPlayer } from '../../contexts/AudioPlayerContext';

export default function VoiceClonePage() {
  const { showPlayer, play } = useAudioPlayer();

  const handleTestAudio = () => {
    showPlayer();
    play();
  };

  return (
    <div className="w-full max-w-5xl">
      <h1 className="text-4xl font-bold tracking-tight mb-8 text-left">Discover</h1>
      <div className="max-w-4xl flex flex-col items-start gap-6">
        <p className="text-base-content/80 text-lg">Select a voice profile, type your text, and generate speech.</p>
        
        <button 
          onClick={handleTestAudio}
          className="btn btn-primary shadow-lg hover:shadow-xl transition-shadow"
        >
          Test Global Audio Player
        </button>
      </div>
    </div>
  );
}
