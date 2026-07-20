import { navigate } from 'vike/client/router';
import { ProfileList } from '@/components/Profile/ProfileList';
import { ProfilesEmptyState } from './_components/ProfilesEmptyState';
import { Profile } from '@/types/audio-clone';
import { useProfiles } from './_hooks/useProfiles';
import { LoadMoreButton } from '@/components/common/LoadMoreButton';

export default function ProfilesPage() {
  const {
    profiles,
    isLoading,
    hasMore,
    loadMore,
    handleDeleteProfile,
  } = useProfiles();

  const handleEdit = (profile: Profile) => {
    navigate(`/profiles/${profile.id}/edit`);
  };

  return (
    <div className="max-w-6xl mx-auto relative w-full">
      {!isLoading && profiles.length === 0 && (<ProfilesEmptyState />)}

      <ProfileList
        profiles={profiles}
        onEdit={handleEdit}
        onDelete={handleDeleteProfile}
        isLoading={isLoading && profiles.length === 0}
      />

      {profiles.length > 0 && (
        <LoadMoreButton
          hasMore={hasMore}
          isLoading={isLoading}
          onClick={loadMore}
        />
      )}
    </div>
  );
}
