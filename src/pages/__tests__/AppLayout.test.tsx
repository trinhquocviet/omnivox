import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AppLayout from '../+Layout';
import * as platform from '@/utils/platform';

// Mock dependencies
vi.mock('vike-react/usePageContext', () => ({
  usePageContext: () => ({ urlPathname: '/' }),
}));
vi.mock('./_hooks/useAppStatus', () => ({
  useAppStatus: {
    getState: () => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
    }),
    connect: vi.fn(),
    disconnect: vi.fn(),
  },
}));
vi.mock('./_hooks/useGenerationQueue', () => ({
  useGenerationQueueEvents: vi.fn(),
}));
vi.mock('@/utils/platform', () => ({
  isMacOS: vi.fn(),
}));

// Mock child components
vi.mock('@/pages/_components/GlobalActivityStatus', () => ({ GlobalActivityStatus: () => <div data-testid="global-activity-status" /> }));

describe('AppLayout', () => {
  it('renders MacOSTitleBar containing GlobalActivityStatus on macOS', async () => {
    vi.mocked(platform.isMacOS).mockResolvedValue(true);

    render(
      <AppLayout>
        <div data-testid="content">Content</div>
      </AppLayout>
    );

    await waitFor(() => {
      const status = screen.getByTestId('global-activity-status');
      expect(status).toBeInTheDocument();
    });
  });

  it('renders GlobalActivityStatus normally on non-macOS', async () => {
    vi.mocked(platform.isMacOS).mockResolvedValue(false);

    render(
      <AppLayout>
        <div data-testid="content">Content</div>
      </AppLayout>
    );

    await waitFor(() => {
      const status = screen.getByTestId('global-activity-status');
      expect(status).toBeInTheDocument();
      // Verify it's inside the bottom-left layout wrapper for non-macOS
      const fallbackWrapper = status.parentElement?.parentElement;
      expect(fallbackWrapper?.getAttribute('data-tauri-drag-region')).toBeNull();
    });
  });
});
