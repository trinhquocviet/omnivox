import { useState, useRef, useEffect, useCallback } from 'react';
import { useMicrophonePermission } from '@/hooks/useMicrophonePermission';
import { getFormattedDateTime } from './timeUtils';

const MAX_RECORD_SECONDS = 10;

interface UseAudioRecorderProps {
  onRecordingComplete: (wavBlob: Blob, url: string, fileName: string) => void;
  onBeforeStart?: () => void;
}

export function useAudioRecorder({ onRecordingComplete, onBeforeStart }: UseAudioRecorderProps) {
  const { requestMicrophone } = useMicrophonePermission();

  const onRecordingCompleteRef = useRef(onRecordingComplete);
  const onBeforeStartRef = useRef(onBeforeStart);

  useEffect(() => {
    onRecordingCompleteRef.current = onRecordingComplete;
    onBeforeStartRef.current = onBeforeStart;
  }, [onRecordingComplete, onBeforeStart]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const stopRecording = useCallback(() => {
    setIsRecording((prev) => {
      if (prev && mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return false;
    });
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isRecording && recordingTime >= MAX_RECORD_SECONDS) {
      stopRecording();
    }
  }, [isRecording, recordingTime, stopRecording]);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const setupMediaRecorder = useCallback((stream: MediaStream) => {
    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;
    chunksRef.current = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const mimeType = mediaRecorder.mimeType || 'audio/webm';
      const rawBlob = new Blob(chunksRef.current, { type: mimeType });

      if (onRecordingCompleteRef.current) {
        const dateTime = getFormattedDateTime();
        try {
          const { blobToWav } = await import('./wavEncoder');
          const wavBlob = await blobToWav(rawBlob);
          const url = URL.createObjectURL(wavBlob);
          onRecordingCompleteRef.current(wavBlob, url, `profile_audio_${dateTime}.wav`);
        } catch (error) {
          console.error('Failed to encode WAV, falling back to raw recording', error);
          const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';
          const url = URL.createObjectURL(rawBlob);
          onRecordingCompleteRef.current(rawBlob, url, `profile_audio_${dateTime}.${extension}`);
        }
      }
    };

    return mediaRecorder;
  }, []);

  const startTimer = useCallback(() => {
    setIsRecording(true);
    setRecordingTime(0);

    timerRef.current = window.setInterval(() => {
      setRecordingTime((prev) => prev + 1);
    }, 1000);
  }, []);

  const startRecording = useCallback(async () => {
    if (onBeforeStartRef.current) onBeforeStartRef.current();

    const stream = await requestMicrophone();
    if (!stream) return;

    const mediaRecorder = setupMediaRecorder(stream);
    mediaRecorder.start();
    startTimer();
  }, [requestMicrophone, setupMediaRecorder, startTimer]);

  return {
    isRecording,
    recordingTime,
    startRecording,
    stopRecording
  };
}
