import { describe, test, expect, vi, beforeEach } from 'vitest';
import { trackAction } from '../logger';
import * as core from '@tauri-apps/api/core';
import { tauriCommands } from '@/config/tauri';

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

describe('Logger Utility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('trackAction invokes track_action command without waiting for response', () => {
    vi.mocked(core.invoke).mockResolvedValue(undefined);

    trackAction('Clicked Button');

    expect(core.invoke).toHaveBeenCalledWith(tauriCommands.trackAction, { action: 'Clicked Button' });
  });

  test('trackAction fails silently if backend is unreachable', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(core.invoke).mockRejectedValue(new Error('Backend offline'));

    // Should not throw
    expect(() => trackAction('Failed Action')).not.toThrow();

    // Since it's a promise, we must wait a tick to ensure no unhandled rejections
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(core.invoke).toHaveBeenCalledWith(tauriCommands.trackAction, { action: 'Failed Action' });
    expect(consoleSpy).not.toHaveBeenCalled(); // No console.error since it fails silently

    consoleSpy.mockRestore();
  });
});
