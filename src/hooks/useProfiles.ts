import { useState, useEffect } from 'react';
import { Profile } from '@/types/audio-clone';
import { rpc } from '@/lib/rpc';
import { tauriCommands } from '@/config/tauri';

export function useProfiles() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        const res = await rpc(tauriCommands.getProfiles, { limit: 1000 });
        setProfiles(res.items);
      } catch (err) {
        console.error('Failed to fetch profiles:', err);
      }
    };
    fetchProfiles();
  }, []);

  const handleSelectProfile = (profile: Profile | null) => {
    setSelectedProfileId(profile ? profile.id : '');
  };

  const selectedProfile = profiles.find(p => p.id === selectedProfileId) || null;

  return {
    profiles,
    selectedProfile,
    handleSelectProfile,
  };
}
