// tests/audioEditorStore.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { useAudioEditorStore, ZOOM_STEPS, ZOOM_LABELS, DEFAULT_ZOOM_IDX } from '../store';
import type { AudioResource } from '../types';

function makeResource(id = 'r1', duration = 5): AudioResource {
  return { id, audioSynthesisId: `gen_${id}`, name: `${id}.wav`, url: `blob:${id}`, duration };
}

function resetStore() {
  useAudioEditorStore.setState({
    clips: [],
    selectedClipId: null,
    editToolbarClipId: null,
    editToolbarPosition: null,
    currentTime: 0,
    isPlaying: false,
    duration: 0,
    pixelsPerSecond: ZOOM_STEPS[DEFAULT_ZOOM_IDX],
    zoomIndex: DEFAULT_ZOOM_IDX,
  });
}

describe('AudioEditorStore', () => {
  beforeEach(resetStore);

  // ─── ZOOM CONSTANTS ───────────────────────────────────────────────────
  describe('zoom constants', () => {
    it('ZOOM_STEPS has 21 entries', () => {
      expect(ZOOM_STEPS.length).toBe(21);
    });

    it('ZOOM_LABELS has 21 entries', () => {
      expect(ZOOM_LABELS.length).toBe(21);
    });

    it('DEFAULT_ZOOM_IDX is 17 (1x = 60 px/s)', () => {
      expect(DEFAULT_ZOOM_IDX).toBe(17);
      expect(ZOOM_STEPS[DEFAULT_ZOOM_IDX]).toBe(60);
      expect(ZOOM_LABELS[DEFAULT_ZOOM_IDX]).toBe('1x');
    });

    it('max zoom is 150 px/s at index 20', () => {
      expect(ZOOM_STEPS[20]).toBe(150);
      expect(ZOOM_LABELS[20]).toBe('2.5x');
    });

    it('min zoom is 9 px/s at index 0', () => {
      expect(ZOOM_STEPS[0]).toBe(9);
      expect(ZOOM_LABELS[0]).toBe('0.15x');
    });
  });

  // ─── addClip ──────────────────────────────────────────────────────────
  describe('addClip', () => {
    it('adds a single clip and updates duration', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 0);
      const { clips, duration } = useAudioEditorStore.getState();
      expect(clips).toHaveLength(1);
      expect(clips[0]!.startTime).toBe(0);
      expect(clips[0]!.endTime).toBe(5);
      expect(duration).toBe(5);
    });

    it('sets correct clip metadata', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 3), 2);
      const clip = useAudioEditorStore.getState().clips[0]!;
      expect(clip.name).toBe('r1.wav');
      expect(clip.resourceId).toBe('r1');
      expect(clip.trimStart).toBe(0);
      expect(clip.trimEnd).toBe(0);
      expect(clip.sourceDuration).toBe(3);
    });

    it('assigns unique IDs to multiple clips', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1'), 0);
      useAudioEditorStore.getState().addClip(makeResource('r2'), 5);
      const { clips } = useAudioEditorStore.getState();
      expect(clips[0]!.id).not.toBe(clips[1]!.id);
    });

    it('sorts clips by startTime', () => {
      useAudioEditorStore.getState().addClip(makeResource('r2', 3), 10);
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 0);
      const { clips } = useAudioEditorStore.getState();
      expect(clips[0]!.startTime).toBe(0);
      expect(clips[1]!.startTime).toBe(10);
    });

    it('duration is the end of the latest clip', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 3), 0);
      useAudioEditorStore.getState().addClip(makeResource('r2', 4), 10);
      expect(useAudioEditorStore.getState().duration).toBe(14);
    });
  });

  // ─── removeClip ───────────────────────────────────────────────────────
  describe('removeClip', () => {
    it('removes the clip and recalculates duration', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 0);
      const { clips } = useAudioEditorStore.getState();
      useAudioEditorStore.getState().removeClip(clips[0]!.id);
      expect(useAudioEditorStore.getState().clips).toHaveLength(0);
      expect(useAudioEditorStore.getState().duration).toBe(0);
    });

    it('clears editToolbarClipId when the deleted clip was active', () => {
      useAudioEditorStore.getState().addClip(makeResource(), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().setEditToolbarClip(id);
      useAudioEditorStore.getState().removeClip(id);
      expect(useAudioEditorStore.getState().editToolbarClipId).toBeNull();
    });

    it('clears selectedClipId when the deleted clip was selected', () => {
      useAudioEditorStore.getState().addClip(makeResource(), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().setSelectedClip(id);
      useAudioEditorStore.getState().removeClip(id);
      expect(useAudioEditorStore.getState().selectedClipId).toBeNull();
    });

    it('does nothing for unknown id', () => {
      useAudioEditorStore.getState().addClip(makeResource(), 0);
      useAudioEditorStore.getState().removeClip('nonexistent');
      expect(useAudioEditorStore.getState().clips).toHaveLength(1);
    });
  });

  // ─── moveClip ─────────────────────────────────────────────────────────
  describe('moveClip', () => {
    it('shifts both startTime and endTime', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().moveClip(id, 3);
      const clip = useAudioEditorStore.getState().clips[0]!;
      expect(clip.startTime).toBe(3);
      expect(clip.endTime).toBe(8);
    });

    it('clamps to 0 when newStartTime is negative', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 2);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().moveClip(id, -3);
      expect(useAudioEditorStore.getState().clips[0]!.startTime).toBe(0);
    });

    it('updates duration after move', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().moveClip(id, 10);
      expect(useAudioEditorStore.getState().duration).toBe(15);
    });
  });

  // ─── resizeClipHead ───────────────────────────────────────────────────
  describe('resizeClipHead', () => {
    it('increases trimStart and shifts startTime forward', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 2);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().resizeClipHead(id, 2);
      const clip = useAudioEditorStore.getState().clips[0]!;
      expect(clip.trimStart).toBe(2);
      expect(clip.startTime).toBe(4);
    });

    it('clamps trimStart to 0', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().resizeClipHead(id, -5);
      expect(useAudioEditorStore.getState().clips[0]!.trimStart).toBe(0);
    });

    it('does not allow trim beyond source duration', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().resizeClipHead(id, 9.5);
      const clip = useAudioEditorStore.getState().clips[0]!;
      expect(clip.trimStart).toBeLessThan(10);
    });
  });

  // ─── resizeClipTail ───────────────────────────────────────────────────
  describe('resizeClipTail', () => {
    it('increases trimEnd and shortens the clip', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().resizeClipTail(id, 2);
      const clip = useAudioEditorStore.getState().clips[0]!;
      expect(clip.trimEnd).toBe(2);
      expect(clip.endTime).toBe(8);
    });

    it('clamps trimEnd to 0', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().resizeClipTail(id, -1);
      expect(useAudioEditorStore.getState().clips[0]!.trimEnd).toBe(0);
    });

    it('updates duration after tail resize', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().resizeClipTail(id, 3);
      expect(useAudioEditorStore.getState().duration).toBe(7);
    });
  });

  // ─── splitClip ────────────────────────────────────────────────────────
  describe('splitClip', () => {
    it('creates two clips at the split point', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().splitClip(id, 4);
      const { clips } = useAudioEditorStore.getState();
      expect(clips).toHaveLength(2);
      expect(clips[0]!.endTime).toBe(4);
      expect(clips[1]!.startTime).toBe(4);
    });

    it('left clip retains original startTime', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 3);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().splitClip(id, 7);
      expect(useAudioEditorStore.getState().clips[0]!.startTime).toBe(3);
    });

    it('right clip ends at original endTime', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().splitClip(id, 4);
      expect(useAudioEditorStore.getState().clips[1]!.endTime).toBe(10);
    });

    it('is a no-op when split point is too close to start', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().splitClip(id, 0.01);
      expect(useAudioEditorStore.getState().clips).toHaveLength(1);
    });

    it('is a no-op when split point is too close to end', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().splitClip(id, 9.99);
      expect(useAudioEditorStore.getState().clips).toHaveLength(1);
    });

    it('assigns different IDs to the two resulting clips', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().splitClip(id, 5);
      const { clips } = useAudioEditorStore.getState();
      expect(clips[0]!.id).not.toBe(clips[1]!.id);
    });

    it('clears editToolbarClipId after split', () => {
      useAudioEditorStore.getState().addClip(makeResource(), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().setEditToolbarClip(id);
      useAudioEditorStore.getState().splitClip(id, 3);
      expect(useAudioEditorStore.getState().editToolbarClipId).toBeNull();
    });
  });

  // ─── copyClip ─────────────────────────────────────────────────────────
  describe('copyClip', () => {
    it('duplicates the clip immediately after the original', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().copyClip(id);
      const { clips } = useAudioEditorStore.getState();
      expect(clips).toHaveLength(2);
      expect(clips[1]!.startTime).toBe(5);
      expect(clips[1]!.endTime).toBe(10);
    });

    it('appends "(copy)" to the clip name', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().copyClip(id);
      expect(useAudioEditorStore.getState().clips[1]!.name).toContain('(copy)');
    });

    it('assigns a unique ID to the copy', () => {
      useAudioEditorStore.getState().addClip(makeResource(), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().copyClip(id);
      const { clips } = useAudioEditorStore.getState();
      expect(clips[0]!.id).not.toBe(clips[1]!.id);
    });

    it('updates duration to include the copy', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 5), 0);
      const id = useAudioEditorStore.getState().clips[0]!.id;
      useAudioEditorStore.getState().copyClip(id);
      expect(useAudioEditorStore.getState().duration).toBe(10);
    });

    it('is a no-op for unknown id', () => {
      useAudioEditorStore.getState().copyClip('nonexistent');
      expect(useAudioEditorStore.getState().clips).toHaveLength(0);
    });
  });

  // ─── zoom ─────────────────────────────────────────────────────────────
  describe('zoom', () => {
    it('default zoom is index 17 (60 px/s)', () => {
      expect(useAudioEditorStore.getState().zoomIndex).toBe(17);
      expect(useAudioEditorStore.getState().pixelsPerSecond).toBe(60);
    });

    it('zoomIn increments to next step', () => {
      useAudioEditorStore.getState().zoomIn();
      expect(useAudioEditorStore.getState().zoomIndex).toBe(18);
      expect(useAudioEditorStore.getState().pixelsPerSecond).toBe(ZOOM_STEPS[18]);
    });

    it('zoomIn is clamped at max index (20)', () => {
      useAudioEditorStore.setState({ zoomIndex: 20, pixelsPerSecond: ZOOM_STEPS[20] });
      useAudioEditorStore.getState().zoomIn();
      expect(useAudioEditorStore.getState().zoomIndex).toBe(20);
    });

    it('canZoomIn returns false at max', () => {
      useAudioEditorStore.setState({ zoomIndex: 20 });
      expect(useAudioEditorStore.getState().canZoomIn()).toBe(false);
    });

    it('zoomOut decrements to previous step', () => {
      useAudioEditorStore.getState().zoomOut();
      expect(useAudioEditorStore.getState().zoomIndex).toBe(16);
      expect(useAudioEditorStore.getState().pixelsPerSecond).toBe(ZOOM_STEPS[16]);
    });

    it('zoomOut is clamped at min index (0)', () => {
      useAudioEditorStore.setState({ zoomIndex: 0, pixelsPerSecond: ZOOM_STEPS[0] });
      useAudioEditorStore.getState().zoomOut();
      expect(useAudioEditorStore.getState().zoomIndex).toBe(0);
    });

    it('canZoomOut returns false at min', () => {
      useAudioEditorStore.setState({ zoomIndex: 0 });
      expect(useAudioEditorStore.getState().canZoomOut()).toBe(false);
    });

    it('setZoomIndex jumps to any valid index', () => {
      useAudioEditorStore.getState().setZoomIndex(5);
      expect(useAudioEditorStore.getState().zoomIndex).toBe(5);
      expect(useAudioEditorStore.getState().pixelsPerSecond).toBe(ZOOM_STEPS[5]);
    });

    it('setZoomIndex clamps to max', () => {
      useAudioEditorStore.getState().setZoomIndex(999);
      expect(useAudioEditorStore.getState().zoomIndex).toBe(20);
    });

    it('setZoomIndex clamps to min', () => {
      useAudioEditorStore.getState().setZoomIndex(-5);
      expect(useAudioEditorStore.getState().zoomIndex).toBe(0);
    });

    it('setZoomIndex to DEFAULT_ZOOM_IDX resets to 1x', () => {
      useAudioEditorStore.getState().setZoomIndex(DEFAULT_ZOOM_IDX);
      expect(useAudioEditorStore.getState().pixelsPerSecond).toBe(60);
      expect(ZOOM_LABELS[DEFAULT_ZOOM_IDX]).toBe('1x');
    });
  });

  // ─── setCurrentTime ───────────────────────────────────────────────────
  describe('setCurrentTime', () => {
    it('clamps to 0 on negative input', () => {
      useAudioEditorStore.getState().setCurrentTime(-5);
      expect(useAudioEditorStore.getState().currentTime).toBe(0);
    });

    it('allows seek when no clips (no upper bound)', () => {
      useAudioEditorStore.getState().setCurrentTime(9999);
      expect(useAudioEditorStore.getState().currentTime).toBe(9999);
    });

    it('sets value within valid range', () => {
      useAudioEditorStore.getState().addClip(makeResource('r1', 10), 0);
      useAudioEditorStore.getState().setCurrentTime(5);
      expect(useAudioEditorStore.getState().currentTime).toBe(5);
    });
  });

  // ─── editToolbar ──────────────────────────────────────────────────────
  describe('editToolbar', () => {
    it('setEditToolbarClip stores id and position', () => {
      useAudioEditorStore.getState().setEditToolbarClip('clip-1', { x: 100, y: 50 });
      const state = useAudioEditorStore.getState();
      expect(state.editToolbarClipId).toBe('clip-1');
      expect(state.editToolbarPosition).toEqual({ x: 100, y: 50 });
    });

    it('setEditToolbarClip with null clears both fields', () => {
      useAudioEditorStore.getState().setEditToolbarClip('clip-1', { x: 10, y: 20 });
      useAudioEditorStore.getState().setEditToolbarClip(null);
      expect(useAudioEditorStore.getState().editToolbarClipId).toBeNull();
      expect(useAudioEditorStore.getState().editToolbarPosition).toBeNull();
    });
  });
});
