import { useState, useCallback } from 'react';
import toast from 'react-hot-toast/headless';
import { validateProfileForm } from '@pagesApp/profiles/_validations';
import { ProfileFormData } from '@pagesApp/profiles/_components/ProfileForm';
import { blobToWav, trimSilenceFromBlob } from '@pagesApp/profiles/_components/ReferenceAudio';

export interface UseProfileEditorProps {
  isReplacing?: boolean;
  onSubmitAction: (
    formData: ProfileFormData,
    bytes: number[],
    audioExtension: string
  ) => Promise<void>;
  onSuccessRedirect?: string;
}

export function useProfileEditor({
  isReplacing = false,
  onSubmitAction,
  onSuccessRedirect = '/profiles',
}: UseProfileEditorProps) {
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const handleAudioChange = useCallback((blob: Blob | null, url: string | null) => {
    setAudioBlob(blob);
    setAudioUrl(url);
  }, []);

  const [formData, setFormData] = useState<ProfileFormData>({
    name: '',
    language: 'auto',
    defaultEngine: 'omnivoice',
    instruct: '',
    refText: '',
  });

  const handleChange = useCallback((updates: Partial<ProfileFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  }, []);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateProfileForm({ name: formData.name, isReplacing, audioBlob, audioUrl, refText: formData.refText })) return;

    // For new profiles, audioBlob is strictly required. For edit, either audioUrl or audioBlob is fine.
    if (!isReplacing && !audioBlob) return;

    setIsSubmitting(true);
    try {
      let bytes: number[] = [];
      let audioExtension = '';

      if (audioBlob) {
        let targetBlob =
          audioBlob.type === 'audio/wav' || audioBlob.type === 'audio/x-wav'
            ? audioBlob
            : await blobToWav(audioBlob);

        targetBlob = await trimSilenceFromBlob(targetBlob);

        const arrayBuffer = await targetBlob.arrayBuffer();
        bytes = Array.from(new Uint8Array(arrayBuffer));
        audioExtension = 'wav';
      }

      await onSubmitAction(formData, bytes, audioExtension);

      toast.success(isReplacing ? 'Profile updated successfully!' : 'Profile created successfully!');
      setTimeout(() => {
        window.location.href = onSuccessRedirect;
      }, 1500);
    } catch (error) {
      console.error('Error submitting profile:', error);
      toast.error(isReplacing ? 'Failed to update profile.' : 'Failed to create profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = !!formData.name.trim() && !!formData.refText.trim() && (!!audioBlob || !!audioUrl) && !isSubmitting;

  return {
    formData,
    setFormData,
    audioBlob,
    audioUrl,
    setAudioUrl,
    handleAudioChange,
    handleChange,
    isSubmitting,
    handleSubmit,
    canSubmit,
  };
}
