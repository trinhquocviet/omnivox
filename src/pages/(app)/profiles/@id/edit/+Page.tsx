import { useState, useEffect } from 'react';
import { convertFileSrc } from '@tauri-apps/api/core';
import { tauriCommands } from '@/config/tauri';
import { usePageContext } from 'vike-react/usePageContext';
import { ProfileForm } from '@pagesApp/profiles/_components/ProfileForm';
import { useProfileEditor } from '@pagesApp/profiles/_hooks/useProfileEditor';
import { Profile } from '@/types/audio-clone';
import toast from 'react-hot-toast/headless';
import { rpc } from '@/lib/rpc';

export default function EditProfilePage() {
  const pageContext = usePageContext();
  const profileId = pageContext.routeParams?.id;

  const [isLoading, setIsLoading] = useState(true);

  const [initialAudioUrl, setInitialAudioUrl] = useState<string | null>(null);
  const [initialAudioFileName, setInitialAudioFileName] = useState('');

  const {
    formData,
    setFormData,
    setAudioUrl,
    handleAudioChange,
    handleChange,
    isSubmitting,
    handleSubmit,
    canSubmit,
  } = useProfileEditor({
    isReplacing: true,
    onSubmitAction: async (data, bytes, audioExtension) => {
      if (!profileId) return;
      await rpc(tauriCommands.updateProfile, {
        id: profileId,
        title: data.name,
        description: '',
        language: data.language,
        refText: data.refText,
        instruct: data.instruct || null,
        defaultEngine: data.defaultEngine || 'omnivoice',
        audioBytes: bytes,
        audioExtension,
      });
    },
  });


  useEffect(() => {
    if (profileId) {
      const fetchProfile = async () => {
        try {
          const profile = await rpc(tauriCommands.getProfile, { id: profileId });
          setFormData({
            name: profile.title || '',
            language: profile.languageShortCode || profile.language || 'auto',
            refText: profile.refText || (profile as any).ref_text || '',
            instruct: profile.instruct || '',
            defaultEngine: profile.modelId || (profile as any).default_engine || 'omnivoice',
          });

          const audioPath = profile.refAudioPath || (profile as any).ref_audio_path;
          if (audioPath) {
            const fileName = audioPath.split(/[/\\]/).pop() || 'existing_audio.wav';
            setInitialAudioFileName(fileName);
            const convertedSrc = convertFileSrc(audioPath);
            setInitialAudioUrl(convertedSrc);
            setAudioUrl(convertedSrc);
          }
        } catch (err) {
          console.error('Failed to fetch profile', err);
          toast.error('Failed to fetch profile: ' + err);
        } finally {
          setIsLoading(false);
        }
      };
      fetchProfile();
    } else {
      setIsLoading(false);
    }
  }, [profileId, setFormData, setAudioUrl]);


  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return (
    <>
      <div className="card bg-base-100 border border-base-300 shadow-sm rounded-2xl">
        <div className="card-body p-6 gap-6">
          <ProfileForm
            id="edit-profile-form"
            formData={formData}
            onChange={handleChange}
            handleAudioChange={handleAudioChange}
            initialAudioUrl={initialAudioUrl}
            initialAudioFileName={initialAudioFileName}
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </>
  );
}
