import { useState, useEffect } from 'react';

function computeWaveformData(rawData: Float32Array, samples: number): Float32Array {
  const blockSize = Math.floor(rawData.length / samples);
  const filteredData = new Float32Array(samples);

  for (let i = 0; i < samples; i++) {
    const blockStart = blockSize * i;
    let sum = 0;
    for (let j = 0; j < blockSize; j++) {
      sum += Math.abs(rawData[blockStart + j] || 0);
    }
    filteredData[i] = sum / blockSize;
  }

  return filteredData;
}

export function useAudioWaveform(url: string | null, samples = 200) {
  const [audioData, setAudioData] = useState<Float32Array | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!url) return;

    let isSubscribed = true;
    const fetchAudio = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();

        // Use an offline context for background decoding
        const audioContext = new window.AudioContext();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        audioContext.close();

        if (!isSubscribed) return;

        const rawData = audioBuffer.getChannelData(0);
        const filteredData = computeWaveformData(rawData, samples);

        setAudioData(filteredData);
      } catch (err) {
        console.error("Failed to decode audio data", err);
      } finally {
        if (isSubscribed) setIsLoading(false);
      }
    };

    fetchAudio();

    return () => {
      isSubscribed = false;
    };
  }, [url, samples]);

  return { audioData, isLoading };
}
