import { memo, Suspense, lazy } from 'react';
import { AudioUpload } from './AudioUpload';
import { AudioRecord } from './AudioRecord';
import { useAudioState } from './useAudioState';
import { useAudioRecorder } from './useAudioRecorder';

const AudioPreview = lazy(() => import('./AudioPreview').then(m => ({ default: m.AudioPreview })));

interface ReferenceAudioInputProps {
  onAudioChange: (blob: Blob | null, url: string | null) => void;
  initialAudioUrl?: string | null;
  initialAudioFileName?: string;
}

interface AudioInputOptionsProps {
  handleFileSelect: (file: File) => void;
  recorder: {
    isRecording: boolean;
    recordingTime: number;
    startRecording: () => void;
    stopRecording: () => void;
  };
}

function AudioInputOptions({
  handleFileSelect,
  recorder,
}: AudioInputOptionsProps) {
  return (
    <div className="flex flex-row w-full items-stretch gap-2">
      <div className="flex-1 flex flex-col justify-center">
        <AudioUpload onFileSelect={handleFileSelect} />
      </div>

      <div className="divider divider-horizontal m-0">
        <span className="text-xs text-primary/80 uppercase font-medium">OR</span>
      </div>

      <div className="flex-1 flex flex-col justify-center">
        <AudioRecord
          isRecording={recorder.isRecording}
          recordingTime={recorder.recordingTime}
          onStart={recorder.startRecording}
          onStop={recorder.stopRecording}
        />
      </div>
    </div>
  );
}

export const ReferenceAudioInput = memo(function ReferenceAudioInput({
  onAudioChange,
  initialAudioUrl = null,
  initialAudioFileName = '',
}: ReferenceAudioInputProps) {
  const {
    audioBlob,
    audioUrl,
    audioFileName,
    clearAudio,
    setAudio,
    handleFileSelect,
  } = useAudioState(onAudioChange, initialAudioUrl, initialAudioFileName);

  const {
    isRecording,
    recordingTime,
    startRecording,
    stopRecording,
  } = useAudioRecorder({
    onRecordingComplete: setAudio,
    onBeforeStart: clearAudio,
  });

  const showPreview = !!audioUrl && !isRecording;

  return (
    <div>
      {showPreview && (
        <Suspense
          fallback={<div className="h-32 w-full rounded-xl bg-base-200/40 border border-base-300 animate-pulse" />}
        >
          <AudioPreview
            audioUrl={audioUrl}
            audioBlob={audioBlob}
            audioFileName={audioFileName}
            onClear={clearAudio}
          />
        </Suspense>
      )}
      {!showPreview && (
        <AudioInputOptions
          handleFileSelect={handleFileSelect}
          recorder={{
            isRecording,
            recordingTime,
            startRecording,
            stopRecording,
          }}
        />
      )}
    </div>
  );
});
