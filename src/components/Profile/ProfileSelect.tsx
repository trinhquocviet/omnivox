import { useMemo } from 'react';
import { User, Play } from 'lucide-react';
import { clsx } from 'clsx';
import { Select } from '@/components/common/Select';
import type { SelectOption } from '@/components/common/Select/types';
import { Profile } from '@/types/audio-clone';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';
import { api } from '@/config/api';

interface ProfileSelectProps {
  profiles: Profile[];
  selectedProfileId: string | null;
  onChange: (profile: Profile | null) => void;
  className?: string;
}

export function ProfileSelect({ profiles, selectedProfileId, onChange, className }: ProfileSelectProps) {
  const { showPlayer } = useAudioPlayerStore();

  const profileOptions = useMemo(() => {
    return [
      { value: 'default_system', label: 'Default system' },
      ...profiles.map(p => ({
        value: p.id,
        label: p.title || 'Unnamed Profile',
      }))
    ];
  }, [profiles]);

  const renderProfileOption = (option: SelectOption<string>, isSelected: boolean) => {
    const profile = profiles.find(p => p.id === option.value);
    if (!profile) return <div>{option.label}</div>;

    return (
      <div className="flex items-start justify-between w-full gap-2">
        <div className="flex flex-col flex-1 min-w-0">
          <span className={clsx("line-clamp-2", profile.title.length > 25 ? "text-xs" : "text-sm")}>
            {profile.title}
          </span>
        </div>
        <button
          className="btn btn-xs btn-circle btn-ghost text-primary shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            const rawPath = api.getProfileAudio(profile.id);
            showPlayer(rawPath, profile.title || 'Profile Audio', { autoStart: true, autoClose: true });
          }}
          title="Play reference audio"
        >
          <Play size={12} className="ml-0.5" />
        </button>
      </div>
    );
  };

  return (
    <Select
      icon={User}
      options={profileOptions}
      value={selectedProfileId || 'default_system'}
      onChange={(val) => {
        if (val === 'default_system' || val === '') {
          onChange(null);
        } else {
          const selected = profiles.find(p => p.id === val);
          if (selected) onChange(selected);
        }
      }}
      placeholder="Select Profile"
      size="sm"
      searchable
      className={className || ''}
      renderOption={renderProfileOption}
    />
  );
}
