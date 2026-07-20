import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { PageHeader } from '../PageHeader';
import { usePageContext } from 'vike-react/usePageContext';

vi.mock('vike-react/usePageContext', () => ({
  usePageContext: vi.fn(),
}));

describe('PageHeader', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const setupMockContext = (config: { title?: string; description?: string }) => {
    vi.mocked(usePageContext).mockReturnValue({ config } as any);
  };

  it('returns null when there is no title and no description', () => {
    setupMockContext({});
    const { container } = render(<PageHeader />);
    expect(container.firstChild).toBeNull();
  });

  it('displays title only when description is missing', () => {
    setupMockContext({ title: 'My Title' });
    render(<PageHeader />);
    expect(screen.getByText('My Title')).toBeInTheDocument();
    expect(screen.queryByText(/description/i)).toBeNull();
  });

  it('displays both title and description when both are provided', () => {
    setupMockContext({ title: 'My Title', description: 'My Description' });
    render(<PageHeader />);
    expect(screen.getByText('My Title')).toBeInTheDocument();
    expect(screen.getByText('My Description')).toBeInTheDocument();
  });
});
