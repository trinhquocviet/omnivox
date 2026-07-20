import { memo, useMemo } from 'react';
import { useAudioSyntheses } from '@/hooks/useAudioSyntheses';
import { GenerationStatus } from '@/types/synthesis';
import { AudioCard } from '@/components/AudioCard';
import { useDraggable } from '@dnd-kit/core';
import { useModels } from '@/hooks/useModels';
import { getModelNameFromSnapshot, extractProfileTitle } from '@/utils/synthesisHelper';

// A single draggable clip item
function DraggableLibraryClip({ item }: { item: any }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `lib_${item.id}`,
    data: {
      type: 'library_clip',
      item,
    }
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: isDragging ? 50 : 1,
  } : undefined;

  return (
    <AudioCard
      variant="clip"
      ref={setNodeRef}
      {...(style ? { style } : {})}
      className={isDragging ? "opacity-80 border-primary shadow-lg" : "border-base-300 shadow-sm hover:border-primary/40 transition-colors"}
      item={item}
      dragHandleProps={{ ...listeners, ...attributes }}
    />
  );
}

export const ClipLibrary = memo(function ClipLibrary() {
  const { synthesesQuery: historyQuery, data: history } = useAudioSyntheses();

  const { models: modelsData } = useModels();

  // Show all completed generations as requested by user
  const availableClips = useMemo(() => {
    return history
      .filter(synthesis => synthesis.status === GenerationStatus.Completed && synthesis.outputPath)
      .map(synthesis => ({
        ...synthesis,
        text: synthesis.text || '',
        audioPath: synthesis.outputPath,
        modelName: getModelNameFromSnapshot(synthesis.generation?.modelSnapshot, modelsData),
        profileTitle: extractProfileTitle(synthesis.generation)
      }));
  }, [history, modelsData]);

  return (
    <div className="flex-1 border-b border-base-300 bg-base-100/50 flex flex-col z-10 relative min-h-0">
      <div className="flex-1 overflow-x-auto p-4 flex gap-3 items-center" style={{ WebkitOverflowScrolling: 'touch' }}>
        {historyQuery.isLoading && <div className="text-sm opacity-50 px-2">Loading audios...</div>}

        {!historyQuery.isLoading && availableClips.length === 0 && (
          <div className="text-sm opacity-50 px-2 border border-dashed border-base-300 rounded-lg p-4 bg-base-200/50">
            No generated voices found. Go create some voices first.
          </div>
        )}

        {availableClips.map(item => (
          <DraggableLibraryClip
            key={item.id}
            item={item}
          />
        ))}
      </div>
    </div>
  );
});
