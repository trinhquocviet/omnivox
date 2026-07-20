import { describe, it, expect, beforeEach } from 'vitest';
import { useEngineStore } from '@/hooks/useEngineStore';

describe('useEngineStore', () => {
  beforeEach(() => {
    // Usually ENGINES_JSON is static, but just in case
  });

  it('loads engines from JSON', () => {
    const engines = useEngineStore.getState().engines;
    expect(engines.length).toBeGreaterThan(0);
  });

  it('resolveEngineId normalizes ids', () => {
    const resolve = useEngineStore.getState().resolveEngineId;
    
    // Exact match
    expect(resolve('omnivoice')).toBe('omnivoice');
    
    // Display name match (case insensitive)
    expect(resolve('OmniVoice')).toBe('omnivoice');
    
    // Unknown engine just returns the lowercased input
    expect(resolve('UnknownEngine')).toBe('unknownengine');
  });

  it('getEngine returns correct engine info', () => {
    const engine = useEngineStore.getState().getEngine('OmniVoice');
    expect(engine).toBeDefined();
    expect(engine?.id).toBe('omnivoice');
    
    const unknown = useEngineStore.getState().getEngine('UnknownEngine');
    expect(unknown).toBeUndefined();
  });
});
