import { create } from 'zustand';
import ENGINES_JSON from '../../shared/data/engines.json';

export interface EngineInfo {
  id: string; // "omnivoice" — canonical ID
  displayName: string; // "OmniVoice" — for display
  version: string;
  features: string[];
}

interface EngineStore {
  engines: EngineInfo[];
  getEngine: (id: string) => EngineInfo | undefined;
  resolveEngineId: (input: string) => string;
}

export const useEngineStore = create<EngineStore>((set, get) => ({
  engines: ENGINES_JSON as EngineInfo[],
  getEngine: (id: string) => {
    const canonicalId = get().resolveEngineId(id);
    return get().engines.find((e) => e.id === canonicalId);
  },
  resolveEngineId: (input: string) => {
    // Normalizes "OmniVoice" or any casing to "omnivoice"
    // Also try to match displayName if input doesn't match ID
    const { engines } = get();
    const lowerInput = input.toLowerCase();
    
    // Exact match first
    let matched = engines.find((e) => e.id === lowerInput);
    if (!matched) {
      matched = engines.find((e) => e.displayName.toLowerCase() === lowerInput);
    }
    
    return matched ? matched.id : lowerInput;
  },
}));
