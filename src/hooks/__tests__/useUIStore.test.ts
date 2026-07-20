import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from '@/hooks/useUIStore';

describe('useUIStore', () => {
  beforeEach(() => {
    useUIStore.setState({ isSidebarExpanded: true });
  });

  it('has correct initial state', () => {
    expect(useUIStore.getState().isSidebarExpanded).toBe(true);
  });

  it('toggleSidebar toggles state', () => {
    useUIStore.getState().toggleSidebar();
    expect(useUIStore.getState().isSidebarExpanded).toBe(false);
    
    useUIStore.getState().toggleSidebar();
    expect(useUIStore.getState().isSidebarExpanded).toBe(true);
  });

  it('setSidebarExpanded sets specific state', () => {
    useUIStore.getState().setSidebarExpanded(false);
    expect(useUIStore.getState().isSidebarExpanded).toBe(false);
    
    useUIStore.getState().setSidebarExpanded(false);
    expect(useUIStore.getState().isSidebarExpanded).toBe(false); // stays false
  });
});
