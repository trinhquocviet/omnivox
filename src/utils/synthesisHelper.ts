import { Generation } from '@/types/synthesis';
import { Story } from '@/types/stories';
import { GenerationSettings } from '@/types/audio-clone';

function parseJsonSnapshot<T>(jsonString: string | null | undefined, defaultValue: T): T {
  if (!jsonString) {
    return defaultValue;
  }
  try {
    return JSON.parse(jsonString) as T;
  } catch {
    return defaultValue;
  }
}

export function extractProfileTitle(generation: Generation): string {
  const profile = parseJsonSnapshot<{ name?: string; title?: string }>(generation.profileSnapshot, {});
  return profile.title || profile.name || '';
}

export function extractModelId(generation: Generation): string {
  const model = parseJsonSnapshot<{ name?: string }>(generation.modelSnapshot, {});
  return model.name || 'OmniVoice';
}

export function extractAdditionalSettings(generation?: Generation): Partial<GenerationSettings> {
  return parseJsonSnapshot<Partial<GenerationSettings>>(generation?.additionalSettings, {});
}

export function findStoryTitle(storyId?: string | null, stories?: Story[]): string | null {
  if (!storyId || !stories) {
    return null;
  }
  const story = stories.find(s => s.id === storyId);
  return story ? story.title : null;
}

/**
 * Safely parses the model snapshot JSON and extracts the model name or ID.
 * Falls back to the raw modelId or 'unknown' if parsing fails.
 */
export function getModelNameFromSnapshot(
  modelSnapshot: string | null | undefined,
  modelsData: { id: string; name: string }[] | undefined,
  fallbackModelId = ''
): string {
  let modelId = fallbackModelId;
  let snapshotName = '';
  
  if (modelSnapshot) {
    try {
      const snap = JSON.parse(modelSnapshot);
      snapshotName = snap.name;
      modelId = snap.id || snap.modelId || snap.model || snap.engine || fallbackModelId;
    } catch {
      // Ignore parsing errors, keep fallback
    }
  }

  if (modelId && modelId !== 'omnivoice' && modelsData) {
    const foundModel = modelsData.find(m => m.id === modelId);
    if (foundModel?.name) {
      return foundModel.name;
    }
  }
  
  return snapshotName || modelId;
}
