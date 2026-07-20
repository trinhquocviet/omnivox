import { useRef, useState } from 'react';
import { FileMusic } from 'lucide-react';
import { clsx } from 'clsx';
import { pickNativeWavFile } from './fileUtils';

const ACCEPTED_AUDIO_TYPES = '.wav, audio/wav, audio/x-wav, audio/wave, audio/vnd.wave, com.microsoft.waveform-audio';

interface AudioUploadProps {
  onFileSelect: (file: File) => void;
}

export function AudioUpload({ onFileSelect }: AudioUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
    e.target.value = '';
  };

  const handleLabelClick = async (e: React.MouseEvent<HTMLLabelElement>) => {
    // If we are running inside Tauri, intercept the click to use the native OS dialog instead.
    // @ts-expect-error - __TAURI_INTERNALS__ is injected by Tauri at runtime
    if (window.__TAURI_INTERNALS__) {
      e.preventDefault();
      
      const file = await pickNativeWavFile();
      if (file) {
        onFileSelect(file);
      }
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  return (
    <label 
      className={clsx(
        'flex flex-col h-full items-center justify-center border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors group',
        {
          'border-primary bg-primary/10': isDragging,
          'border-base-300 bg-base-200/40 hover:bg-base-200/60': !isDragging
        }
      )}
      onClick={handleLabelClick}
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div 
        className={clsx('w-10 h-10 flex items-center justify-center', {
          'text-primary': isDragging,
          'text-base-content/10': !isDragging
        })}
      >
        <FileMusic size={40} />
      </div>
      <p 
        className={clsx('text-center text-sm font-medium my-2 transition-colors', {
          'text-primary': isDragging,
          'text-base-content/40 group-hover:text-base-content/60': !isDragging
        })}
      >
        Drop a WAV file here
      </p>
      <div className="divider my-0 px-8">
        <span className="text-xs text-base-content/30 uppercase font-medium">OR</span>
      </div>
      <div className="mt-2 mb-0">
        <span className="btn btn-secondary btn-sm btn-outline rounded-full px-6">Select file</span>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={ACCEPTED_AUDIO_TYPES}
        onChange={handleFileInputChange}
      />
    </label>
  );
}
