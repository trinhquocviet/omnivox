import { useState, useMemo } from 'react';
import { useStoryResources } from '@/hooks/useStoryResources';
import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { useGenerationQueue } from '@/hooks/useGenerationQueue';
import { GenerationStatus } from '@/types/synthesis';
import { Loader2, Plus } from 'lucide-react';
import { useDraggable } from '@dnd-kit/core';
import { AudioCard } from '@/components/AudioCard';
import { useModels } from '@/hooks/useModels';
import { useResourceData } from '../_hooks/useResourceData';
import { AddGeneralAudioModal } from './AddGeneralAudioModal';

function DraggableResourceClip({ item }: { item: any }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `lib_${item.id}`,
    data: {
      type: 'library_clip',
      item,
    }
  });

  return (
    <AudioCard
      variant="clip"
      ref={setNodeRef}
      className={isDragging ? "opacity-50 border-primary shadow-lg" : "border-base-300 shadow-sm hover:border-primary/40"}
      item={item}
      dragHandleProps={{...listeners, ...attributes}}
    />
  );
}

export function StoryResourceList({ storyId }: { storyId: string }) {
  const { resourcesQuery, addResourceMutation } = useStoryResources(storyId);
  const { data: history, synthesesQuery: historyQuery } = useAudioSyntheses();
  const { tasks: activeTasks } = useGenerationQueue();
  const { models: modelsData } = useModels();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const resources = resourcesQuery.data || [];

  const { combinedResources, availableHistory } = useResourceData(resources, history, modelsData || []);

  const activeStoryGenerations = useMemo(() => 
    activeTasks.filter(t => t.storyId === storyId && (t.status === GenerationStatus.Pending || t.status === GenerationStatus.Running)),
  [activeTasks, storyId]);

  const isLoading = resourcesQuery.isLoading || historyQuery.isLoading;
  const hasResources = !isLoading && combinedResources.length > 0;

  return (
    <>
      <div className="flex flex-col gap-4 h-full">
        <div className="flex-shrink-0 flex justify-between items-center">
          <div className="flex items-center gap-2">
            {activeStoryGenerations.length > 0 && (
              <div className="badge badge-primary badge-sm gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                {activeStoryGenerations.length} active
              </div>
            )}
          </div>

          <button
            className="btn btn-secondary btn-soft btn-sm rounded-full"
            onClick={() => setIsModalOpen(true)}
          >
            <Plus className="w-4 mr-1" /> Add audio
          </button>
        </div>

        <div className="relative flex-1 flex-shrink">
          {isLoading && (
            <div className="text-sm opacity-50 text-center mt-4">Loading resources...</div>
          )}

          {!hasResources && (
            <div className="text-sm opacity-50 text-center border border-dashed border-base-300 rounded-lg p-4 bg-base-200/50 mt-2">
              No resources generated for this story.
            </div>
          )}

          {hasResources && (
            <div className="absolute w-full h-full overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 px-2">
                {combinedResources.map(item => (
                  <DraggableResourceClip
                    key={item.id}
                    item={{ ...item, storyId }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
      <AddGeneralAudioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        availableHistory={availableHistory as any}
        onAdd={async (payload) => {
          await addResourceMutation.mutateAsync(payload);
          setIsModalOpen(false);
        }}
        isAdding={addResourceMutation.isPending}
      />
    </>
  );
}
