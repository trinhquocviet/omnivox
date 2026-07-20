
import { Mic, StopCircle } from 'lucide-react';
import { formatTime } from './timeUtils';

interface AudioRecordProps {
  isRecording: boolean;
  recordingTime: number;
  onStart: () => void;
  onStop: () => void;
}

const RecordButton = ({ onStart }: { onStart: () => void }) => (
  <button
    type="button"
    className="btn btn-danger btn-ghost rounded-full gap-3 px-6 hover:bg-base-300/50"
    onClick={onStart}
  >
    <Mic className="w-4 text-error" />
    <span className="font-medium text-base text-base-content/80">Record Audio</span>
  </button>
);

const RecordingActive = ({ recordingTime, onStop }: { recordingTime: number; onStop: () => void }) => (
  <div className="flex flex-col items-center gap-2">
    <div className="text-2xl font-mono text-error font-bold tracking-widest leading-none">
      {formatTime(recordingTime)}
    </div>
    <button
      type="button"
      className="btn btn-error btn-sm gap-1.5 rounded-full px-6"
      onClick={onStop}
    >
      <StopCircle className="w-4" />
      Stop
    </button>
  </div>
);

export function AudioRecord({
  isRecording,
  recordingTime,
  onStart,
  onStop,
}: AudioRecordProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full">
      {isRecording && (<RecordingActive recordingTime={recordingTime} onStop={onStop} />)}
      {!isRecording && (<RecordButton onStart={onStart} />)}
    </div>
  );
}
