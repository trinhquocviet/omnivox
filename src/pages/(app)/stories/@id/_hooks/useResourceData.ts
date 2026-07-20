import { useMemo } from 'react';
import { GenerationStatus, AudioSynthesisResponse } from '@/types/synthesis';
import { StoryResource } from '@/types/stories';
import { ModelConfig } from '@/types/models';
import { getModelNameFromSnapshot, extractProfileTitle } from '@/utils/synthesisHelper';

export function useResourceData(resources: StoryResource[], history: AudioSynthesisResponse[], modelsData: ModelConfig[]) {
  const combinedResources = useMemo(() => {
    return resources
      .map(res => {
        const syn = res.synthesis;
        const modelName = getModelNameFromSnapshot(syn?.generation?.modelSnapshot, modelsData);

        return {
          ...syn?.generation,
          ...syn,
          id: res.audioSynthesisId,
          name: res.name,
          modelName,
          profileTitle: syn?.generation ? extractProfileTitle(syn.generation) : undefined,
          status: syn?.status || GenerationStatus.Pending,
          audioPath: syn?.outputPath
        };
      })
      .filter(res => res.status);
  }, [resources, modelsData]);

  const availableHistory = useMemo(() => {
    return history
      .filter(h =>
        h.status === GenerationStatus.Completed &&
        h.outputPath &&
        !resources.find(r => r.audioSynthesisId === h.id)
      )
      .map(h => ({
        ...h.generation,
        ...h,
        modelName: getModelNameFromSnapshot(h.generation?.modelSnapshot, modelsData),
        profileTitle: h.generation ? extractProfileTitle(h.generation) : undefined,
        audioPath: h.outputPath
      }));
  }, [history, resources, modelsData]);

  return {
    combinedResources,
    availableHistory,
  };
}
