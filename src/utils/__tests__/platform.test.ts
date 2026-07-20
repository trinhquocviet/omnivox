import { describe, it, expect, vi } from 'vitest';
import { isMacOS } from '../platform';
import { type } from '@tauri-apps/plugin-os';

vi.mock('@tauri-apps/plugin-os', () => ({
  type: vi.fn(),
}));

describe('isMacOS', () => {
  it('should return true when OS is macos', async () => {
    vi.mocked(type).mockResolvedValue('macos');
    const result = await isMacOS();
    expect(result).toBe(true);
  });

  it('should return false when OS is windows', async () => {
    vi.mocked(type).mockResolvedValue('windows');
    const result = await isMacOS();
    expect(result).toBe(false);
  });
});
