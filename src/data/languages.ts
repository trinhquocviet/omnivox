import { useEngineStore } from '@/hooks/useEngineStore';
import OMNIVOICE_LANGUAGES_JSON from '../../shared/data/omnivoice_languages.json';

// Base Language interface applying OOP principles
export interface Language {
  id: string;
  name: string;
}

export interface OmniVoiceLanguage extends Language { }

export const OMNIVOICE_LANGUAGES: OmniVoiceLanguage[] = OMNIVOICE_LANGUAGES_JSON;

export function getLanguages(engineId: string): Language[] {
  const normalizedId = useEngineStore.getState().resolveEngineId(engineId);

  if (normalizedId === 'omnivoice') return OMNIVOICE_LANGUAGES;
  return OMNIVOICE_LANGUAGES; // default fallback
}
