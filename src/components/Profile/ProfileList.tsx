import { Profile } from '@/types/audio-clone';
import { ProfileBox } from './ProfileBox';
import { ProfileBoxLoading } from './ProfileBox.loading';

interface ProfileListProps {
  profiles: Profile[];
  selectedProfileId?: string | null;
  onSelectProfile?: (profile: Profile) => void;
  onEdit?: (profile: Profile) => void;
  onDelete?: (profile: Profile) => void;
  isLoading?: boolean;
}

export function ProfileList({
  profiles,
  selectedProfileId,
  onSelectProfile,
  onEdit,
  onDelete,
  isLoading,
}: ProfileListProps) {
  const gridCols = 3;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
      {isLoading ? (
        /* Render skeleton items */
        Array.from({ length: gridCols === 3 ? 6 : 4 }).map((_, index) => (
          <ProfileBoxLoading key={`skeleton-${index}`} />
        ))
      ) : (
        /* Profile Boxes */
        profiles.map(profile => (
          <ProfileBox
            key={profile.id}
            profile={profile}
            isSelected={profile.id === selectedProfileId}
            onSelect={onSelectProfile}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))
      )}
    </div>
  );
}
