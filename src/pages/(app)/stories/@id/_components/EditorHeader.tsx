import { useState, memo } from 'react';
import { navigate } from 'vike/client/router';
import { ArrowLeft, Edit3, Save, Loader2 } from 'lucide-react';
import { useStoryDetailQuery } from '@/hooks/useStoryDetailQuery';
import { useAudioEditorStore } from './AudioEditor/store';
import { EditStoryModal } from './EditStoryModal';
import toast from 'react-hot-toast/headless';
import { useQueryClient } from '@tanstack/react-query';

interface EditorHeaderProps {
  storyId: string;
}

export const EditorHeader = memo(function EditorHeader({ storyId }: EditorHeaderProps) {
  const {
    storyQuery,
    addClipMutation,
    reorderClipsMutation,
    removeClipMutation,
    buildStoryMutation,
    exportStory
  } = useStoryDetailQuery(storyId);
  const story = storyQuery.data;
  const audioClips = useAudioEditorStore(state => state.clips);
  const queryClient = useQueryClient();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  if (!story) return null;

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      // Sort clips by startTime
      const sortedClips = [...audioClips].sort((a, b) => a.startTime - b.startTime);
      const backendClips = [...story.clips];

      // Use the actual timeline clip IDs to detect deletions
      const currentIds = new Set(sortedClips.map(c => c.id));
      const deletedClips = backendClips.filter(c => !currentIds.has(c.id));

      for (const dc of deletedClips) {
        await removeClipMutation.mutateAsync(dc.id);
      }

      let currentTimeSeconds = 0;
      const layoutList = [];

      for (let i = 0; i < sortedClips.length; i++) {
        const c = sortedClips[i]!;
        const gapSeconds = Math.max(0, c.startTime - currentTimeSeconds);
        const gapMs = Math.round(gapSeconds * 1000);
        const trimStartMs = Math.max(0, Math.round(c.trimStart * 1000));
        const trimEndMs = Math.max(0, Math.round(c.trimEnd * 1000));
        let clipId = c.id;

        // If the clip is marked as local, it's a locally generated split/copy/new clip
        const isNew = c.isLocal === true;

        if (isNew) {
          const res = await addClipMutation.mutateAsync({
            audioSynthesisId: c.audioSynthesisId,
            position: Date.now() + i, // Use temporary position to avoid UNIQUE constraint
            gapMs,
            trimStartMs,
            trimEndMs,
          });
          clipId = res.id;

          // Update the local store so subsequent saves recognize the backend ID
          useAudioEditorStore.setState(state => ({
            clips: state.clips.map(clip => clip.id === c.id ? { ...clip, id: clipId, isLocal: false } : clip)
          }));
        }

        layoutList.push({ id: clipId, position: i, gapMs, trimStartMs, trimEndMs });
        currentTimeSeconds = c.endTime;
      }

      await reorderClipsMutation.mutateAsync(layoutList);

      // Wait for the query to be invalidated and refetched before allowing another save
      await queryClient.invalidateQueries({ queryKey: ['story', storyId] });
      toast.success('Story saved successfully');
    } catch (err) {
      console.error('Failed to save story', err);
      toast.error('Failed to save story');
    } finally {
      setIsSaving(false);
    }
  };


  return (
    <>
      <header className="h-16 flex items-center justify-between relative px-2">
        <div className="flex items-center gap-3 overflow-hidden">
          <button
            onClick={() => navigate('/stories')}
            className="btn btn-ghost btn-circle btn-sm shrink-0"
            title="Back to Stories"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-end gap-2">
              <h1 className="text-2xl font-bold text-primary tracking-tight truncate">{story.title}</h1>
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="btn btn-ghost btn-xs btn-circle opacity-50 hover:opacity-100 mb-1"
                title="Edit Details"
              >
                <Edit3 className="w-3" />
              </button>
            </div>
            <p className="text-gray-500 text-sm truncate max-w-lg">
              {story.description || ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 ml-4">
          <button
            onClick={() => {
              useAudioEditorStore.getState().setIsPlaying(false);
              handleSave();
            }}
            disabled={isSaving}
            className="btn btn-primary rounded-full btn-sm px-4"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save
          </button>
        </div>
      </header>

      <EditStoryModal
        storyId={storyId}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        storyData={story}
      />
    </>
  );
});
