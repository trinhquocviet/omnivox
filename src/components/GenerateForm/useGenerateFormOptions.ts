import { useMemo } from 'react';
import { OMNIVOICE_LANGUAGES } from '@/data/languages';
import { useModels } from '@/hooks/useModels';
import { isModelReady } from '@/types/models';

export function useGenerateFormOptions() {
  const { models: modelsData, isLoading: isLoadingModels } = useModels();

  const languageOptions = useMemo(() => [
    { value: 'auto', label: 'Auto detect' },
    ...OMNIVOICE_LANGUAGES.map(l => ({ value: l.id, label: l.name })),
  ], []);

  const modelOptions = useMemo(() => {
    const baseOptions = [{ value: 'omnivoice', label: 'OmniVoice' }];
    if (!modelsData) return baseOptions;

    const downloadedModels = modelsData.filter(m => isModelReady(m));
    const additionalOptions = downloadedModels.map(m => ({ value: m.id, label: m.name }));

    const allOptions = [...baseOptions, ...additionalOptions];
    return Array.from(new Map(allOptions.map(item => [item.value, item])).values());
  }, [modelsData]);

  return { languageOptions, modelOptions };
}
