import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GlobalActivityStatus } from '../GlobalActivityStatus';
import { useAppStatus } from '@/hooks/useAppStatus';
import * as platform from '@/utils/platform';
import { ModelStatus } from '@/types/models';

vi.mock('@/hooks/useAppStatus', () => ({
  useAppStatus: vi.fn(),
}));

vi.mock('@/utils/platform', () => ({
  isMacOS: vi.fn(),
}));

describe('GlobalActivityStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(platform.isMacOS).mockResolvedValue(false);
  });

  afterEach(() => {
    cleanup();
  });

  const setupMockStore = (audioQueueCount: number, models: any[] = []) => {
    vi.mocked(useAppStatus).mockReturnValue({ audioQueueCount, models, sidecars: [] } as any);
  };

  it('returns null when there is no activity', () => {
    setupMockStore(0, []);
    const { container } = render(<GlobalActivityStatus />);
    expect(container.firstChild).toBeNull();
  });

  it('displays specific model name and progress when 1 model is downloading', () => {
    setupMockStore(0, [
      { name: 'ModelA', status: ModelStatus.DOWNLOADING, downloadProgress: 0.5 }
    ]);
    render(<GlobalActivityStatus />);
    expect(screen.getByText('ModelA (50%)')).toBeInTheDocument();
  });

  it('displays aggregate average progress when multiple models are downloading', () => {
    setupMockStore(0, [
      { name: 'ModelA', status: ModelStatus.DOWNLOADING, downloadProgress: 0.4 },
      { name: 'ModelB', status: ModelStatus.DOWNLOADING, downloadProgress: 0.8 }
    ]);
    render(<GlobalActivityStatus />);
    expect(screen.getByText('2 models (60% overall)')).toBeInTheDocument();
  });

  it('displays audio generation count when queue > 0', () => {
    setupMockStore(3, []);
    render(<GlobalActivityStatus />);
    expect(screen.getByText('Generating 3')).toBeInTheDocument();
  });

  it('applies fixed layout classes on non-macOS', async () => {
    setupMockStore(1, []);
    vi.mocked(platform.isMacOS).mockResolvedValue(false);
    
    render(<GlobalActivityStatus />);
    
    // We need to await useEffect if isMacOS affects state.
    // Wait for the state update:
    const containerDiv = screen.getByText('Generating 1').parentElement?.parentElement;
    expect(containerDiv).toHaveClass('fixed w-full px-4 bottom-0 pb-2 justify-start z-50 pointer-events-none');
  });
});
