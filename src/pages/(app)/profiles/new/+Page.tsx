import { tauriCommands } from '@/config/tauri';
import { ProfileForm } from '@pagesApp/profiles/_components/ProfileForm';
import { useProfileEditor } from '@pagesApp/profiles/_hooks/useProfileEditor';
import { rpc } from '@/lib/rpc';

export default function NewProfilePage() {
  const {
    formData,
    handleAudioChange,
    handleChange,
    isSubmitting,
    handleSubmit,
    canSubmit,
  } = useProfileEditor({
    isReplacing: false,
    onSubmitAction: async (data, bytes, audioExtension) => {
      await rpc(tauriCommands.createProfile, {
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

  return (
    <>
      <div className="card bg-base-100 border border-base-300 shadow-sm rounded-2xl">
        <div className="card-body p-6 gap-6">
          <ProfileForm
            id="create-profile-form"
            formData={formData}
            onChange={handleChange}
            handleAudioChange={handleAudioChange}
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </>
  );
}
