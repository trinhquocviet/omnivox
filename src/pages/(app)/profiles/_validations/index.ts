import toast from 'react-hot-toast/headless';

export interface ProfileValidationData {
  name: string;
  isReplacing?: boolean;
  audioBlob: Blob | null;
  audioUrl: string | null;
  refText: string;
}

export function validateProfileForm(data: ProfileValidationData): boolean {
  if (!data.name.trim()) {
    toast.error('Please enter a profile name.');
    return false;
  }

  // If isReplacing is explicitly false, we don't validate audio and refText.
  // This happens when editing an existing profile but not replacing audio.
  const checkAudio = data.isReplacing !== false;

  if (checkAudio) {
    if (!data.audioBlob && !data.audioUrl) {
      toast.error(
        data.isReplacing
          ? 'Please provide an audio recording or upload an audio file to replace.'
          : 'Please provide an audio recording or upload an audio file.'
      );
      return false;
    }
    if (!data.refText.trim()) {
      toast.error(
        data.isReplacing
          ? 'Please enter the reference text for the new audio.'
          : 'Please enter the reference text.'
      );
      return false;
    }
  }

  return true;
}
