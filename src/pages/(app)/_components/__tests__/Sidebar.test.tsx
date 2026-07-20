import React from 'react';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Sidebar } from '../Sidebar';
import { useUIStore } from '@/hooks/useUIStore';

// Mock dependencies
vi.mock('@/hooks/useUIStore', () => ({
  useUIStore: vi.fn(),
}));

vi.mock('../AppStatusWidget', () => ({
  AppStatusWidget: () => <div data-testid="app-status-widget">AppStatusWidget Mock</div>,
}));

vi.mock('../SidebarNav', () => ({
  SidebarNav: ({ isExpanded }: { isExpanded: boolean }) => (
    <div data-testid="sidebar-nav" data-expanded={isExpanded}>SidebarNav Mock</div>
  ),
}));

describe('Sidebar', () => {
  const mockToggleSidebar = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const setupMockStore = (isSidebarExpanded: boolean) => {
    vi.mocked(useUIStore).mockReturnValue({
      isSidebarExpanded,
      toggleSidebar: mockToggleSidebar,
    } as any);
  };

  it('shows collapsed classes when isSidebarExpanded is false', () => {
    setupMockStore(false);
    const { container } = render(<Sidebar urlPathname="/" />);
    const aside = container.querySelector('aside');
    expect(aside).toHaveClass('w-[74px]');
    expect(aside).not.toHaveClass('w-48');
    
    // Check that SidebarNav receives the correct prop
    expect(screen.getByTestId('sidebar-nav')).toHaveAttribute('data-expanded', 'false');
  });

  it('shows expanded classes when isSidebarExpanded is true', () => {
    setupMockStore(true);
    const { container } = render(<Sidebar urlPathname="/" />);
    const aside = container.querySelector('aside');
    expect(aside).toHaveClass('w-48');
    expect(aside).not.toHaveClass('w-[74px]');

    // Check that SidebarNav receives the correct prop
    expect(screen.getByTestId('sidebar-nav')).toHaveAttribute('data-expanded', 'true');
  });

  it('calls toggleSidebar when toggle button is clicked', () => {
    setupMockStore(true);
    render(<Sidebar urlPathname="/" />);
    const toggleButton = screen.getByTitle('Sidebar toggle');
    fireEvent.click(toggleButton);
    expect(mockToggleSidebar).toHaveBeenCalledTimes(1);
  });
});
