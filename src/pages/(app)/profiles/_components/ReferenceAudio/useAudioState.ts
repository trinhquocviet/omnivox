import { useState, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast/headless';
import { isValidWavFile } from './fileUtils';

export function useAudioState(
  onAudioChange: (blob: Blob | null, url: string | null) => void,
  initialAudioUrl: string | null = null,
  initialAudioFileName: string = ''
) {
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(initialAudioUrl);
  const [audioFileName, setAudioFileName] = useState(initialAudioFileName);

  useEffect(() => {
    setAudioUrl(initialAudioUrl);
    setAudioFileName(initialAudioFileName);
  }, [initialAudioUrl, initialAudioFileName]);

  // Cleanup object URL on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      setAudioUrl((prevUrl) => {
        if (prevUrl && prevUrl.startsWith('blob:')) URL.revokeObjectURL(prevUrl);
        return prevUrl;
      });
    };
  }, []);

  const clearAudio = useCallback(() => {
    setAudioUrl((prevUrl) => {
      if (prevUrl && prevUrl.startsWith('blob:')) URL.revokeObjectURL(prevUrl);
      return null;
    });
    setAudioBlob(null);
    setAudioFileName('');
    onAudioChange(null, null);
  }, [onAudioChange]);

  const setAudio = useCallback((blob: Blob, url: string, fileName: string) => {
    setAudioUrl((prevUrl) => {
      if (prevUrl && prevUrl.startsWith('blob:')) URL.revokeObjectURL(prevUrl);
      return url;
    });
    setAudioBlob(blob);
    setAudioFileName(fileName);
    onAudioChange(blob, url);
  }, [onAudioChange]);

  const handleFileSelect = useCallback((file: File) => {
    if (!isValidWavFile(file)) {
      toast.error('Only .wav files are supported. Please select a WAV file.');
      return;
    }
    if (file.size > 1 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 1 MB.');
      return;
    }

    clearAudio();
    const url = URL.createObjectURL(file);
    setAudio(file, url, file.name);
  }, [clearAudio, setAudio]);

  return {
    audioBlob,
    audioUrl,
    audioFileName,
    clearAudio,
    setAudio,
    handleFileSelect
  };
}
