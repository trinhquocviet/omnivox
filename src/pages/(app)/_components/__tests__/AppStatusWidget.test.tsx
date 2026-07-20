import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AppStatusWidget } from '../AppStatusWidget';
import { useAppStatus, SIDECAR_STATUS, SidecarStatus } from '@/hooks/useAppStatus';

// Mock the store hook
vi.mock('@/hooks/useAppStatus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/useAppStatus')>();
  return {
    ...actual,
    useAppStatus: Object.assign(vi.fn(), {
      getState: vi.fn(),
      setState: vi.fn(),
      subscribe: vi.fn(),
    })
  };
});

describe('AppStatusWidget', () => {
  const mockConnect = vi.fn();
  const mockDisconnect = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const setupMockStore = (isConnected: boolean, sidecars: SidecarStatus[]) => {
    vi.mocked(useAppStatus).mockImplementation((selector: any) => {
      const state = {
        sidecars,
        isConnected,
        connect: mockConnect,
        disconnect: mockDisconnect,
      };
      return selector(state);
    });
  };

  it('calls connect on mount and disconnect on unmount', () => {
    setupMockStore(false, []);
    const { unmount } = render(<AppStatusWidget />);
    expect(mockConnect).toHaveBeenCalledTimes(1);
    unmount();
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  it('shows green indicator when connected and OmniVoice is RUNNING', () => {
    setupMockStore(true, [
      { id: 'omnivoice', name: 'OmniVoice', status: SIDECAR_STATUS.RUNNING }
    ]);
    const { container } = render(<AppStatusWidget />);
    const indicator = container.querySelector('.rounded-full');
    expect(indicator).toHaveClass('status-success');
  });

  it('shows red indicator when connected and OmniVoice is ERROR', () => {
    setupMockStore(true, [
      { id: 'omnivoice', name: 'OmniVoice', status: SIDECAR_STATUS.ERROR }
    ]);
    const { container } = render(<AppStatusWidget />);
    const indicator = container.querySelector('.rounded-full');
    expect(indicator).toHaveClass('status-error');
  });

  it('shows gray indicator when not connected regardless of sidecar status', () => {
    setupMockStore(false, [
      { id: 'omnivoice', name: 'OmniVoice', status: SIDECAR_STATUS.RUNNING }
    ]);
    const { container } = render(<AppStatusWidget />);
    const indicator = container.querySelector('.rounded-full');
    expect(indicator).toHaveClass('bg-gray-400');
  });
});
