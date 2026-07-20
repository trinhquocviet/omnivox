import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { LoadMoreButton } from './LoadMoreButton';

describe('LoadMoreButton', () => {
  let intersectionCallback: IntersectionObserverCallback | null = null;
  let mockObserve: Mock;
  let mockDisconnect: Mock;

  beforeEach(() => {
    mockObserve = vi.fn();
    mockDisconnect = vi.fn();

    class MockIntersectionObserver {
      root = null;
      rootMargin = '';
      thresholds = [];
      constructor(callback: IntersectionObserverCallback) {
        intersectionCallback = callback;
      }
      observe = mockObserve;
      unobserve = vi.fn();
      disconnect = mockDisconnect;
      takeRecords = () => [];
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    intersectionCallback = null;
  });

  it('renders "Load More" when hasMore is true and not loading', () => {
    render(<LoadMoreButton onClick={vi.fn()} isLoading={false} hasMore={true} />);
    expect(screen.getByText('Load More')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /load more items/i })).not.toBeDisabled();
  });

  it('renders "Loading..." and disables button when isLoading is true', () => {
    render(<LoadMoreButton onClick={vi.fn()} isLoading={true} hasMore={true} />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /loading more items/i })).toBeDisabled();
  });

  it('renders "No more items to load" when hasMore is false', () => {
    render(<LoadMoreButton onClick={vi.fn()} isLoading={false} hasMore={false} />);
    expect(screen.getByText('No more items to load')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('calls onClick when button is clicked manually', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<LoadMoreButton onClick={onClick} isLoading={false} hasMore={true} />);
    
    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when button is clicked but is loading', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<LoadMoreButton onClick={onClick} isLoading={true} hasMore={true} />);
    
    await user.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('calls onClick automatically when component intersects viewport', () => {
    const onClick = vi.fn();
    render(<LoadMoreButton onClick={onClick} isLoading={false} hasMore={true} />);
    
    // Simulate element coming into view
    expect(intersectionCallback).toBeDefined();
    if (intersectionCallback) {
      const entry = { isIntersecting: true } as IntersectionObserverEntry;
      intersectionCallback([entry], {} as IntersectionObserver);
    }
    
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick automatically on intersect if already loading', () => {
    const onClick = vi.fn();
    render(<LoadMoreButton onClick={onClick} isLoading={true} hasMore={true} />);
    
    if (intersectionCallback) {
      const entry = { isIntersecting: true } as IntersectionObserverEntry;
      intersectionCallback([entry], {} as IntersectionObserver);
    }
    
    expect(onClick).not.toHaveBeenCalled();
  });

  it('sets up and cleans up IntersectionObserver correctly', () => {
    const { unmount } = render(<LoadMoreButton onClick={vi.fn()} isLoading={false} hasMore={true} />);
    
    expect(mockObserve).toHaveBeenCalledTimes(1);
    
    unmount();
    
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });
});
