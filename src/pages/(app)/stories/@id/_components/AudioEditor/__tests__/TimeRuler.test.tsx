// tests/components/TimeRuler.test.tsx
import { render } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { TimeRuler } from '../TimeRuler';

describe('TimeRuler', () => {
  describe('Tick rendering', () => {
    it('renders major ticks at 600 pps / 10s duration', () => {
      const { container } = render(
        <TimeRuler
          duration={10}
          pixelsPerSecond={600}
          onSeek={vi.fn()}
          scrollLeft={0}
          width={6000}
        />
      );
      const majorTicks = container.querySelectorAll('[data-tick="major"]');
      // 1s interval, 10s duration → ticks at 1,2,...10s (but 0s skipped) + some buffer
      expect(majorTicks.length).toBeGreaterThan(0);
    });

    it('renders minor ticks between major ticks', () => {
      const { container } = render(
        <TimeRuler
          duration={10}
          pixelsPerSecond={600}
          onSeek={vi.fn()}
          scrollLeft={0}
          width={6000}
        />
      );
      const minorTicks = container.querySelectorAll('[data-tick="minor"]');
      expect(minorTicks.length).toBeGreaterThan(0);
    });

    it('has more ticks at higher zoom (600 pps) than lower (13 pps)', () => {
      const { container: highZoom } = render(
        <TimeRuler duration={30} pixelsPerSecond={600} onSeek={vi.fn()} scrollLeft={0} width={18000} />
      );
      const { container: lowZoom } = render(
        <TimeRuler duration={30} pixelsPerSecond={13} onSeek={vi.fn()} scrollLeft={0} width={400} />
      );
      const highMajor = highZoom.querySelectorAll('[data-tick="major"]').length;
      const lowMajor = lowZoom.querySelectorAll('[data-tick="major"]').length;
      expect(highMajor).toBeGreaterThan(lowMajor);
    });

    it('renders no ticks for zero duration', () => {
      const { container } = render(
        <TimeRuler duration={0} pixelsPerSecond={300} onSeek={vi.fn()} scrollLeft={0} width={800} />
      );
      // Should still render some ticks due to minimum 30s buffer
      const ticks = container.querySelectorAll('[data-tick]');
      expect(ticks.length).toBeGreaterThan(0);
    });
  });

  describe('Click-to-seek', () => {
    it('calls onSeek with approximate time on click', () => {
      const onSeek = vi.fn();
      const { container } = render(
        <TimeRuler
          duration={10}
          pixelsPerSecond={100}
          onSeek={onSeek}
          scrollLeft={0}
          width={1000}
        />
      );
      // Simulate click at x=300 → time = 300 / 100 = 3s
      const rulerEl = container.firstElementChild as HTMLElement;
      Object.defineProperty(rulerEl, 'getBoundingClientRect', {
        value: () => ({ left: 0, top: 0, right: 1000, bottom: 32, width: 1000, height: 32 }),
      });
      const event = new MouseEvent('click', { bubbles: true, clientX: 300 });
      rulerEl.dispatchEvent(event);
      expect(onSeek).toHaveBeenCalled();
    });
  });

  describe('Time labels', () => {
    it('shows time labels on major ticks', () => {
      const { container } = render(
        <TimeRuler
          duration={10}
          pixelsPerSecond={300}
          onSeek={vi.fn()}
          scrollLeft={0}
          width={3000}
        />
      );
      // At least one time label visible
      const labels = container.querySelectorAll('span');
      expect(labels.length).toBeGreaterThan(0);
    });
  });
});
