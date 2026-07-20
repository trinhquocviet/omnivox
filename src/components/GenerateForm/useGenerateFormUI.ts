import { useState, useCallback } from 'react';

export function useGenerateFormUI() {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isAreaFocused, setIsAreaFocused] = useState(false);
  const [isInstructFocused, setIsInstructFocused] = useState(false);

  const isEditable = isAreaFocused || isInstructFocused;

  const handleAreaFocus = useCallback(() => setIsAreaFocused(true), []);

  const handleAreaBlur = useCallback((e: React.FocusEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsAreaFocused(false);
      setIsInstructFocused(false);
    }
  }, []);

  const onToggleAdvanced = useCallback(() => setIsAdvancedOpen(prev => !prev), []);
  const onInstructFocus = useCallback(() => setIsInstructFocused(true), []);

  return {
    isAdvancedOpen,
    isAreaFocused,
    isInstructFocused,
    isEditable,
    onToggleAdvanced,
    onInstructFocus,
    onAreaFocus: handleAreaFocus,
    onAreaBlur: handleAreaBlur,
  };
}
