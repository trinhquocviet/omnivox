import { Plus } from 'lucide-react';
import { useProfiles } from './_hooks/useProfiles';

export function ProfilesHeaderActions() {
  const { profiles, isLoading } = useProfiles();

  return (
    <div className="flex items-center gap-4">
      <span className="text-sm font-medium text-base-content/60">
        {profiles.length} profiles
      </span>

      <button
        className="btn btn-primary rounded-full shadow-md shadow-primary/20"
        onClick={() => {
          window.location.href = '/profiles/new';
        }}
        disabled={isLoading && profiles.length === 0}
      >
        <Plus className="size-4" /> Add Profile
      </button>
    </div>
  );
}
