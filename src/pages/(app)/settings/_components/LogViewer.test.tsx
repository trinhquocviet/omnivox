import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import { LogViewer } from './LogViewer';
import * as core from '@tauri-apps/api/core';
import * as event from '@tauri-apps/api/event';
import { tauriCommands, tauriEvents } from '@/config/tauri';

// Mock Tauri modules
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(),
}));

// Mock scrollIntoView
window.HTMLElement.prototype.scrollIntoView = vi.fn();

describe('LogViewerComponent', () => {
  let listenCallback: (event: { payload: string }) => void;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup navigator.clipboard mock
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn(),
      },
    });

    // Mock invoke to return initial logs
    vi.mocked(core.invoke).mockResolvedValue('Initial log line 1\nInitial log line 2\n');

    // Mock listen to capture the callback
    vi.mocked(event.listen).mockImplementation(async (eventName, callback) => {
      listenCallback = callback as any;
      return vi.fn() as any; // return unlisten function
    });
  });

  test('FE_LOG_01: Verify initial log loading and rendering', async () => {
    render(<LogViewer />);

    // Wait for the async invoke to resolve and state to update
    await waitFor(() => {
      const logContent = screen.getByText(/Initial log line 1/);
      expect(logContent).toBeInTheDocument();
    });

    expect(core.invoke).toHaveBeenCalledWith(tauriCommands.getInitialLogs, undefined);
    expect(event.listen).toHaveBeenCalledWith(tauriEvents.logEmitted, expect.any(Function));
  });

  test('FE_LOG_02: Verify real-time log appending', async () => {
    render(<LogViewer />);

    await waitFor(() => {
      expect(screen.getByText(/Initial log line 1/)).toBeInTheDocument();
    });

    // Simulate real-time event
    act(() => {
      listenCallback({ payload: 'New Error Line' });
    });

    // Verify it was appended
    await waitFor(() => {
      const logContent = screen.getByText(/New Error Line/);
      expect(logContent).toBeInTheDocument();
    });
  });

});
