import { useState, useEffect, useCallback, useRef } from 'react';
import { ask } from '@tauri-apps/plugin-dialog';
import { tauriCommands } from '@/config/tauri';
import { Profile } from '@/types/audio-clone';
import { rpc } from '@/lib/rpc';

export function useProfiles() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [hasMore, setHasMore] = useState(true);
  const cursorRef = useRef<string | null>(null);

  const fetchProfiles = useCallback(async (isLoadMore = false) => {
    if (!isLoadMore) {
      cursorRef.current = null;
      setHasMore(true);
    }

    if (isLoadMore && !hasMore) return;

    try {
      setIsLoading(true);
      const res = await rpc(tauriCommands.getProfiles, {
        cursor: cursorRef.current,
        limit: 12
      });

      setProfiles(prev => isLoadMore ? [...prev, ...res.items] : res.items);
      setHasMore(res.hasMore);
      cursorRef.current = res.nextCursor;
    } catch (err) {
      console.error('Failed to fetch profiles:', err);
    } finally {
      setIsLoading(false);
    }
  }, [hasMore]);

  useEffect(() => {
    fetchProfiles(false);
  }, []);

  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      fetchProfiles(true);
    }
  }, [isLoading, hasMore, fetchProfiles]);

  const handleDeleteProfile = async (profile: Profile) => {
    const profileTitle = profile.title;

    const confirmed = await ask(
      `Are you sure you want to delete the profile "${profileTitle}"?\nThis action cannot be undone. Any generations using this profile will show as detached.`,
      { title: 'Delete Profile', kind: 'warning' }
    );

    if (confirmed) {
      try {
        await rpc(tauriCommands.deleteProfile, {
          id: profile.id,
        });
        await fetchProfiles(false);
      } catch (err) {
        console.error('Failed to delete profile:', err);
        alert('Failed to delete profile: ' + err);
      }
    }
  };

  return {
    profiles,
    isLoading,
    hasMore,
    loadMore,
    handleDeleteProfile,
  };
}

