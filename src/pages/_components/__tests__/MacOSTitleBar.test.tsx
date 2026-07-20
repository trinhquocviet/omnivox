import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MacOSTitleBar } from '../MacOSTitleBar';

describe('MacOSTitleBar', () => {
  it('renders with drag region on macOS', () => {
    const { container } = render(
      <MacOSTitleBar isMac={true} className="custom-class">
        <div data-testid="child">Test Child</div>
      </MacOSTitleBar>
    );

    const dragRegion = container.querySelector('[data-tauri-drag-region="true"]');
    const wrapper = dragRegion?.parentElement;

    expect(dragRegion).toBeInTheDocument();
    expect(wrapper).toHaveClass('absolute top-0 left-0 right-0 z-[9999] select-none');
    expect(wrapper).toHaveClass('custom-class');
  });

  it('renders children only on non-macOS', () => {
    render(
      <MacOSTitleBar isMac={false}>
        <div data-testid="child">Test Child</div>
      </MacOSTitleBar>
    );

    const child = screen.getByTestId('child');
    expect(child).toBeInTheDocument();

    // Parent element should not be the drag region wrapper
    expect(child.parentElement?.getAttribute('data-tauri-drag-region')).toBeNull();
  });
});
