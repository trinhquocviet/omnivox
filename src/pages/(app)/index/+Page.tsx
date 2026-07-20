import { useState, useEffect, useCallback, useMemo } from 'react';
import { tauriCommands } from '@/config/tauri';
import { GenerateForm } from '@/components/GenerateForm';
import { Profile } from '@/types/audio-clone';
import { useGenerationQueue } from '@/hooks/useGenerationQueue';
import { rpc } from '@/lib/rpc';

import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { useStoriesQuery } from '@/hooks/useStoriesQuery';
import { AudioSynthesisList } from './_components/AudioSynthesisList';
import { GenerationStatus } from '@/types/synthesis';
import { extractProfileTitle, extractModelId, findStoryTitle } from '@/utils/synthesisHelper';

export default function VoiceClonePage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isProfilesLoading, setIsProfilesLoading] = useState(true);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const { enqueueTask, isProcessing, tasks, fetchTasks, removeTask, cancelTask } = useGenerationQueue();
  const { data: audioHistory, deleteAudioSynthesis, invalidateSynthesesQuery } = useAudioSyntheses();
  const { stories } = useStoriesQuery();

  const handleDeleteSynthesis = useCallback((id: string) => {
    deleteAudioSynthesis(id);
  }, [deleteAudioSynthesis]);

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        setIsProfilesLoading(true);
        const res = await rpc(tauriCommands.getProfiles, { limit: 1000 });
        setProfiles(res.items);
      } catch (err) {
        console.error('Failed to fetch profiles:', err);
      } finally {
        setIsProfilesLoading(false);
      }
    };
    fetchProfiles();
    fetchTasks();
  }, []);

  const handleSelectProfile = (profile: Profile | null) => {
    setSelectedProfileId(profile ? profile.id : '');
  };

  const selectedProfile = profiles.find(p => p.id === selectedProfileId) || null;

  const viewModels = useMemo(() => {
    return audioHistory
      .slice(0, 10)
      .map(item => ({
        id: item.id,
        generationId: item.generationId,
        status: item.status as GenerationStatus,
        errorMessage: item.generation?.errorMessage || null,
        text: item.text,
        language: item.language,
        modelId: item.generation ? extractModelId(item.generation) : '',
        profileTitle: item.generation ? extractProfileTitle(item.generation) : '',
        profileId: item.profileId,
        storyName: findStoryTitle(item.storyId, stories),
        outputPath: item.outputPath,
      }));
  }, [audioHistory, stories]);

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full space-y-8">
      {/* Text Synthesis Area */}
      <GenerateForm
        profiles={profiles}
        selectedProfile={selectedProfile}
        onSelectProfile={handleSelectProfile}
        onSubmit={async (text, settings) => {
          await enqueueTask({
            text,
            settings,
            profileId: selectedProfile?.id || null
          });
          invalidateSynthesesQuery();
        }}
        isProcessing={isProcessing}
      />

      {/* Syntheses History List */}
      {viewModels.length > 0 && (
        <section className="space-y-4 pb-8">
          <h3 className="text-xl text-base-content font-semibold">Syntheses history</h3>
          <div className="space-y-3">
            <AudioSynthesisList
              items={viewModels}
            />
          </div>
        </section>
      )}
    </div>
  );
}
