import { useState, Suspense, lazy, useCallback } from 'react';
import { usePageContext } from 'vike-react/usePageContext';
import { DndContext, pointerWithin, useSensor, useSensors, PointerSensor } from '@dnd-kit/core';
import { Loader2 } from 'lucide-react';

// Hooks
import { useStoryDetailQuery } from '@/hooks/useStoryDetailQuery';
import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { useGenerationQueue } from '@/hooks/useGenerationQueue';
import { useProfiles } from '@/hooks/useProfiles';
import { useStoryClips } from './_hooks/useStoryClips';
import { useStoryDragAndDrop } from './_hooks/useStoryDragAndDrop';

// Components
import { GenerateForm } from '@/components/GenerateForm';
import { StoryResourceList } from './_components/ResourceList';
import { StoryDragOverlay } from './_components/StoryDragOverlay';
import { EditorHeader } from './_components/EditorHeader';

// Types
import { GenerationSettings } from '@/types/audio-clone';

const AudioEditor = lazy(() => import('./_components/AudioEditor'));

export default function StoryEditorPage() {
  const pageContext = usePageContext();
  const storyId = pageContext.routeParams?.id as string;

  // Data fetching hooks
  const { storyQuery } = useStoryDetailQuery(storyId);
  const { synthesesQuery: historyQuery, data: history, invalidateSynthesesQuery } = useAudioSyntheses();
  const { enqueueTask, isProcessing } = useGenerationQueue();
  const { profiles, selectedProfile, handleSelectProfile } = useProfiles();

  // State
  const [audioName, setAudioName] = useState('');
  const [isTextFilled, setIsTextFilled] = useState(false);

  // Business logic hooks
  const { durationCache } = useStoryClips(storyId, storyQuery, history);
  const {
    activeId,
    activeItem,
    activeType,
    isOverTimeline,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  } = useStoryDragAndDrop(durationCache);

  // Sensors for drag and drop
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  // Event handlers
  const handleGenerate = useCallback(async (text: string, settings: GenerationSettings) => {
    let finalName = audioName.trim();
    if (!finalName) {
      finalName = text.trim().split(/\s+/).slice(0, 20).join(' ') || 'Untitled audio';
    }
    await enqueueTask({
      text,
      settings,
      profileId: selectedProfile?.id || null,
      storyId,
      name: finalName
    });
    invalidateSynthesesQuery();
    setAudioName('');
  }, [audioName, enqueueTask, selectedProfile?.id, storyId, invalidateSynthesesQuery]);

  // Render logic
  if (storyQuery.isLoading || historyQuery.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="size-10 animate-spin text-primary opacity-50" />
      </div>
    );
  }

  if (storyQuery.isError) {
    return (
      <div className="grid min-h-screen place-items-center text-error">
        Failed to load story details.
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
      onDragStart={handleDragStart}
      collisionDetection={pointerWithin}
    >
      <div className="flex flex-col h-full">
        <EditorHeader storyId={storyId} />
        <div className="flex flex-col flex-1 min-w-0">
          <div className="flex flex-1 min-h-0 rounded-t-2xl overflow-hidden bg-base-100 border-x border-t border-base-300">
            <div className="w-1/3">
              <GenerateForm
                variant="compact"
                profiles={profiles}
                selectedProfile={selectedProfile}
                onSelectProfile={handleSelectProfile}
                onSubmit={handleGenerate}
                isProcessing={isProcessing}
                onTextChange={setIsTextFilled}
                className="rounded-none rounded-s border-0 border-r border-base-300"
                footerExtra={
                  <input
                    type="text"
                    placeholder="Audio name (optional)"
                    value={audioName}
                    onChange={(e) => setAudioName(e.target.value)}
                    disabled={!isTextFilled}
                    className="input input-primary input-sm rounded-full"
                  />
                }
              />
            </div>
            <div className="relative flex flex-col w-2/3 p-4">
              <StoryResourceList storyId={storyId} />
            </div>
          </div>
          <div className="shrink-0 border-t border-base-300 rounded-b-2xl overflow-hidden">
            <Suspense fallback={<AudioEditorSkeleton />}>
              <AudioEditor storyName={storyQuery.data?.title} />
            </Suspense>
          </div>
        </div>
      </div>

      <StoryDragOverlay
        activeId={activeId}
        activeType={activeType}
        activeItem={activeItem}
        isOverTimeline={isOverTimeline}
      />

    </DndContext>
  );
}

function AudioEditorSkeleton() {
  return (
    <div className="flex flex-col h-64 bg-base-100 p-4 gap-4 w-full">
      <div className="flex items-center justify-between animate-pulse">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-full bg-base-300" />
          <div className="size-8 rounded bg-base-300" />
          <div className="size-8 rounded bg-base-300" />
        </div>
        <div className="h-6 w-32 rounded bg-base-300" />
      </div>
      <div className="flex flex-col flex-1 gap-3 mt-2 animate-pulse">
        <div className="flex items-center gap-4">
          <div className="w-20 h-12 rounded bg-base-300" />
          <div className="flex-1 h-12 rounded bg-base-200/50 border border-base-300 p-2 flex items-center">
            <div className="h-8 w-1/3 rounded bg-base-300" />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-20 h-12 rounded bg-base-300" />
          <div className="flex-1 h-12 rounded bg-base-200/50 border border-base-300 p-2 flex items-center justify-center">
            <div className="h-8 w-1/4 rounded bg-base-300 mr-20" />
          </div>
        </div>
      </div>
    </div>
  );
}
