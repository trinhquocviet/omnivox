import { useMemo, useCallback } from 'react';
import { getLocalizedOptions, parseSelectedValues, resolveCategoryExclusivity } from './utils';

export function useAudioDesign(value: string, language: string, onChange: (value: string) => void) {
  const options = useMemo(() => getLocalizedOptions(language), [language]);

  const selectedValues = useMemo(() => parseSelectedValues(value, language), [value, language]);

  const handleSelectChange = useCallback((newValuesRaw: string | string[]) => {
    const newValues = Array.isArray(newValuesRaw) ? newValuesRaw : [newValuesRaw];
    const finalSelection = resolveCategoryExclusivity(newValues, selectedValues);
    const commaSeparated = finalSelection.join(', ');
    onChange(commaSeparated);
  }, [selectedValues, onChange]);

  return {
    options,
    selectedValues,
    handleSelectChange
  };
}
