import { Select } from '@/components/common/Select';
import { AudioDesignSelect } from '@/components/AudioDesignSelect';
import ReferenceAudio from './ReferenceAudio';
import { OMNIVOICE_LANGUAGES } from '@/data/languages';
import { useModels } from '@/hooks/useModels';

const LANGUAGE_OPTIONS = [
  { value: 'auto', label: 'Auto Detect' },
  ...OMNIVOICE_LANGUAGES.map((lang) => ({ value: lang.id, label: lang.name })),
];

export interface ProfileFormData {
  name: string;
  language: string;
  defaultEngine: string;
  instruct: string;
  refText: string;
}

interface ProfileFormProps {
  id: string;
  formData: ProfileFormData;
  onChange: (updates: Partial<ProfileFormData>) => void;
  handleAudioChange: (blob: Blob | null, url: string | null) => void;
  initialAudioUrl?: string | null;
  initialAudioFileName?: string;
  onSubmit: (e: React.FormEvent) => void;
}

export function ProfileForm({
  id,
  formData,
  onChange,
  handleAudioChange,
  initialAudioUrl,
  initialAudioFileName,
  onSubmit,
}: ProfileFormProps) {
  const { models, isLoading } = useModels();
  
  const modelOptions = models.map((model) => ({
    value: model.id,
    label: model.name,
  }));

  return (
    <form id={id} onSubmit={onSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="flex flex-col gap-6">
        <fieldset className="fieldset">
          <legend className="fieldset-legend">Profile Name</legend>
          <input
            type="text"
            className="input input-bordered w-full"
            placeholder="e.g., Studio Narrator"
            value={formData.name}
            onChange={(e) => onChange({ name: e.target.value })}
            required
          />
        </fieldset>

        <fieldset className="fieldset">
          <legend className="fieldset-legend">Language</legend>
          <Select
            options={LANGUAGE_OPTIONS}
            value={formData.language}
            onChange={(val) => onChange({ language: val as string })}
            placeholder="Select language..."
            className="w-full"
          />
        </fieldset>

        <fieldset className="fieldset">
          <legend className="fieldset-legend">Default Model</legend>
          <Select
            options={modelOptions}
            value={formData.defaultEngine}
            onChange={(val) => onChange({ defaultEngine: val as string })}
            placeholder={isLoading ? "Loading models..." : "Select model..."}
            className="w-full"
            disabled={isLoading}
          />
        </fieldset>

        <fieldset className="fieldset">
          <legend className="fieldset-legend">Instruct Style</legend>
          <AudioDesignSelect
            value={formData.instruct}
            onChange={(val) => onChange({ instruct: val })}
            language={formData.language}
            dropdownClassName="max-h-[180px]"
          />
        </fieldset>
      </div>

      <div className="flex flex-col gap-6">
        <fieldset className="fieldset">
          <legend className="fieldset-legend">Reference Audio</legend>
          <ReferenceAudio
            onAudioChange={handleAudioChange}
            initialAudioUrl={initialAudioUrl ?? null}
            {...(initialAudioFileName !== undefined ? { initialAudioFileName } : {})}
          />
        </fieldset>

        <fieldset className="fieldset">
          <legend className="fieldset-legend">
            Reference Text <span className="text-error">*</span>
          </legend>
          <textarea
            className="textarea textarea-bordered w-full resize-none"
            rows={4}
            placeholder="Type or paste the exact words spoken..."
            value={formData.refText}
            onChange={(e) => onChange({ refText: e.target.value })}
            required
          />
        </fieldset>
      </div>
    </form>
  );
}
