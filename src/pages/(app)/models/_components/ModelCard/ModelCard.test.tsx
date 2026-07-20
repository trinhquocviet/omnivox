import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ModelCard } from './ModelCard';
import { ModelConfig, ModelStatus } from '@/types/models';

// Mock dependencies
vi.mock('@tauri-apps/plugin-opener', () => ({
  openUrl: vi.fn(),
  openPath: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-dialog', () => ({
  confirm: vi.fn(),
}));

// Create a wrapper for react-query
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
};

describe('ModelCard UI', () => {
  const baseModel: ModelConfig = {
    id: 'test-model',
    name: 'Test Model',
    engineType: 'omnivoice',
    size: '1GB',
    introduction: 'Test intro',
    features: [],
    projectUrl: 'https://example.com',
    status: ModelStatus.DOWNLOADED,
    hasUpdate: false,
  };

  it('UI-01: Renders circular icon buttons for a downloaded model', () => {
    renderWithProviders(<ModelCard model={baseModel} />);

    // Check if the actions exist
    const deleteButton = screen.getByRole('button', { name: /clear download/i });
    expect(deleteButton).toBeDefined();
    expect(deleteButton.className).toContain('btn-circle');

    const checkUpdateButton = screen.getByRole('button', { name: /check updates/i });
    expect(checkUpdateButton).toBeDefined();
  });

  it('UI-02: Cancel button is shown when model is downloading', () => {
    const downloadingModel: ModelConfig = { ...baseModel, status: ModelStatus.DOWNLOADING };
    renderWithProviders(<ModelCard model={downloadingModel} />);

    const cancelButton = screen.getByRole('button', { name: /cancel download/i });
    expect(cancelButton).toBeDefined();
  });
});
