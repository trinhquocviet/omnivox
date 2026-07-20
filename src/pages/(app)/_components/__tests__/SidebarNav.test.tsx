import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { SidebarNav } from '../SidebarNav';

describe('SidebarNav', () => {
  afterEach(() => {
    cleanup();
  });

  it('marks "Generate" item as active when urlPathname is /', () => {
    render(<SidebarNav urlPathname="/" isExpanded={true} />);
    const generateLink = screen.getByText('Generate').closest('a');
    expect(generateLink).toHaveClass('bg-primary/10 text-primary');
  });

  it('marks "Profiles" item as active using startsWith logic', () => {
    render(<SidebarNav urlPathname="/profiles/new" isExpanded={true} />);
    const profilesLink = screen.getByText('Profiles').closest('a');
    expect(profilesLink).toHaveClass('bg-primary/10 text-primary');
  });

  it('marks "Generate" as inactive when on a different path', () => {
    render(<SidebarNav urlPathname="/profiles" isExpanded={true} />);
    const generateLink = screen.getByText('Generate').closest('a');
    expect(generateLink).not.toHaveClass('bg-primary/10 text-primary');
    expect(generateLink).toHaveClass('text-base-content/70');
  });

  it('adds title attributes to links when collapsed (isExpanded=false)', () => {
    const { container } = render(<SidebarNav urlPathname="/" isExpanded={false} />);
    const generateLink = container.querySelector('a[href="/"]');
    expect(generateLink).toHaveAttribute('title', 'Generate');
  });

  it('does not add title attributes to links when expanded (isExpanded=true)', () => {
    const { container } = render(<SidebarNav urlPathname="/" isExpanded={true} />);
    const generateLink = container.querySelector('a[href="/"]');
    expect(generateLink).not.toHaveAttribute('title');
  });
});
