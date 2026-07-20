import { useState, useEffect, useCallback } from 'react';
import { GenerationSettings, Profile } from '@/types/audio-clone';
import { OMNIVOICE_LANGUAGES } from '@/data/languages';
import { useGenerateFormOptions } from './useGenerateFormOptions';
import { useGenerateFormUI } from './useGenerateFormUI';

const createDefaultSettings = (): GenerationSettings => ({
  language: 'auto',
  instruct: '',
  refText: '',
  refAudioPath: '',
  modelId: 'omnivoice',
  inferenceSteps: 32,
  guidanceScale: 2.0,
  speed: 1.0,
  duration: null,
  denoise: true,
  preprocessPrompt: true,
  postprocessOutput: true,
});

export function useGenerateForm(
  selectedProfile: Profile | null,
  isProcessing: boolean,
  onSubmit: (text: string, settings: GenerationSettings) => void,
  onSelectProfile: (profile: Profile | null) => void,
  onTextChange?: ((hasText: boolean) => void) | undefined,
  initialText?: string,
  initialSettings?: Partial<GenerationSettings>
) {
  const [text, setText] = useState(initialText || '');
  const [settings, setSettings] = useState<GenerationSettings>({
    ...createDefaultSettings(),
    ...initialSettings
  });

  const options = useGenerateFormOptions();
  const ui = useGenerateFormUI();

  useEffect(() => {
    if (onTextChange) {
      onTextChange(!!text.trim());
    }
  }, [text, onTextChange]);

  useEffect(() => {
    if (selectedProfile) {
      setSettings(prev => ({
        ...prev,
        language: selectedProfile.language || 'auto',
        instruct: selectedProfile.instruct || '',
        refText: selectedProfile.refText,
        refAudioPath: selectedProfile.refAudioPath,
        modelId: selectedProfile.modelId || 'omnivoice',
      }));
    }
  }, [selectedProfile]);

  const handleGenerateClick = useCallback((e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim() || isProcessing) return;
    onSubmit(text, settings);
    setText('');
  }, [text, isProcessing, settings, onSubmit]);

  const handleClear = useCallback(() => {
    setText('');
    onSelectProfile(null);
    setSettings(createDefaultSettings());
  }, [onSelectProfile]);

  const handleEngineChange = useCallback((val: string) => {
    setSettings(prev => {
      const next = { ...prev, modelId: val };
      if (prev.language !== 'auto' && !OMNIVOICE_LANGUAGES.some(l => l.id === prev.language)) {
        next.language = 'auto';
      }
      return next;
    });
  }, []);

  const canGenerate = !!text.trim() && !isProcessing;

  const onSettingsChange = useCallback((partial: Partial<GenerationSettings>) => {
    setSettings(prev => ({ ...prev, ...partial }));
  }, []);

  return {
    text,
    settings,
    canGenerate,
    onSettingsChange,
    onClear: handleClear,
    onInputTextChange: setText,
    onGenerateClick: handleGenerateClick,
    onEngineChange: handleEngineChange,
    ...options,
    ...ui
  };
}
