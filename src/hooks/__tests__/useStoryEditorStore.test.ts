import { describe, it, expect, beforeEach } from 'vitest';
import { useStoryEditorStore, TimelineClip } from '@/hooks/useStoryEditorStore';
import { DEFAULT_ZOOM_LEVEL } from '@/utils/timeline';

function resetStore() {
  useStoryEditorStore.setState({
    story: null,
    tracks: [{ id: 't1', name: 'Track 1' }],
    timelineClips: [],
    playback: {
      isPlaying: false,
      currentTimeMs: 0,
      zoomLevel: DEFAULT_ZOOM_LEVEL,
    },
    ui: {
      selectedClipId: null,
    },
  });
}

const mockClip: Omit<TimelineClip, 'isSaved' | 'startOffsetMs' | 'endOffsetMs' | 'isLocked'> = {
  id: 'clip1',
  trackId: 't1',
  audioSynthesisId: 'gen1',
  label: 'Test Clip',
  startTimeMs: 1000,
  durationMs: 5000,
  audioPath: null,
};

describe('StoryEditorStore', () => {
  beforeEach(resetStore);

  describe('Track Actions', () => {
    it('addTrack adds a new track', () => {
      useStoryEditorStore.getState().addTrack();
      const tracks = useStoryEditorStore.getState().tracks;
      expect(tracks.length).toBe(2);
      expect(tracks[1]!.name).toBe('Track 2');
    });

    it('removeTrack removes a track and its clips', () => {
      useStoryEditorStore.getState().addTrack();
      const trackId = useStoryEditorStore.getState().tracks[1]!.id;
      
      useStoryEditorStore.getState().addClipToTrack({ ...mockClip, trackId });
      expect(useStoryEditorStore.getState().timelineClips.length).toBe(1);

      useStoryEditorStore.getState().removeTrack(trackId);
      expect(useStoryEditorStore.getState().tracks.length).toBe(1);
      expect(useStoryEditorStore.getState().timelineClips.length).toBe(0);
    });
  });

  describe('Clip Actions', () => {
    it('addClipToTrack adds a clip', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      const clips = useStoryEditorStore.getState().timelineClips;
      expect(clips.length).toBe(1);
      expect(clips[0]!.id).toBe('clip1');
      expect(clips[0]!.isSaved).toBe(false);
      expect(clips[0]!.startOffsetMs).toBe(0);
    });

    it('updateClipDuration updates duration', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      useStoryEditorStore.getState().updateClipDuration('clip1', 8000);
      expect(useStoryEditorStore.getState().timelineClips[0]!.durationMs).toBe(8000);
    });

    it('moveClip updates track and start time', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      useStoryEditorStore.getState().addTrack();
      const track2Id = useStoryEditorStore.getState().tracks[1]!.id;
      
      useStoryEditorStore.getState().moveClip({ clipId: 'clip1', trackId: track2Id, startTimeMs: 2000 });
      const clip = useStoryEditorStore.getState().timelineClips[0];
      expect(clip!.trackId).toBe(track2Id);
      expect(clip!.startTimeMs).toBe(2000);
    });

    it('removeClip removes clip and deselects', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      useStoryEditorStore.getState().selectClip('clip1');
      expect(useStoryEditorStore.getState().ui.selectedClipId).toBe('clip1');
      
      useStoryEditorStore.getState().removeClip('clip1');
      expect(useStoryEditorStore.getState().timelineClips.length).toBe(0);
      expect(useStoryEditorStore.getState().ui.selectedClipId).toBe(null);
    });

    it('trimClipStart clamps properly and adjusts startTimeMs', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      // duration 5000, start 1000
      useStoryEditorStore.getState().trimClipStart('clip1', 1000);
      let clip = useStoryEditorStore.getState().timelineClips[0];
      expect(clip!.startOffsetMs).toBe(1000);
      expect(clip!.startTimeMs).toBe(2000); // 1000 + 1000
      
      // try invalid trim that exceeds duration - 100
      useStoryEditorStore.getState().trimClipStart('clip1', 4950);
      clip = useStoryEditorStore.getState().timelineClips[0];
      expect(clip!.startOffsetMs).toBe(4900); // max allowed: duration (5000) - endOffset (0) - 100
    });

    it('trimClipEnd clamps properly', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      useStoryEditorStore.getState().trimClipEnd('clip1', 2000);
      let clip = useStoryEditorStore.getState().timelineClips[0];
      expect(clip!.endOffsetMs).toBe(2000);

      // try invalid trim that exceeds duration - startOffset - 100
      useStoryEditorStore.getState().trimClipStart('clip1', 1000);
      useStoryEditorStore.getState().trimClipEnd('clip1', 4000);
      clip = useStoryEditorStore.getState().timelineClips[0];
      expect(clip!.endOffsetMs).toBe(3900); // duration (5000) - start (1000) - 100
    });

    it('splitClipAtTime splits a clip correctly', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip); // start 1000, duration 5000 (ends 6000)
      useStoryEditorStore.getState().selectClip('clip1');
      useStoryEditorStore.getState().splitClipAtTime('clip1', 3000); // split at 2000 relative
      
      const clips = useStoryEditorStore.getState().timelineClips;
      expect(clips.length).toBe(2);
      expect(clips.find(c => c.id === 'clip1')).toBeUndefined();
      
      const left = clips.find(c => c.id.endsWith('_L'));
      const right = clips.find(c => c.id.endsWith('_R'));
      
      expect(left).toBeDefined();
      expect(right).toBeDefined();
    });

    it('splitClipAtTime ignores invalid boundaries', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      useStoryEditorStore.getState().splitClipAtTime('clip1', 0); // before start
      expect(useStoryEditorStore.getState().timelineClips.length).toBe(1);

      useStoryEditorStore.getState().splitClipAtTime('clip2_not_exist', 3000);
      expect(useStoryEditorStore.getState().timelineClips.length).toBe(1);
    });

    it('duplicateClip duplicates at the end of original clip', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      useStoryEditorStore.getState().duplicateClip('clip1');
      const clips = useStoryEditorStore.getState().timelineClips;
      expect(clips.length).toBe(2);
      
      const dup = clips.find(c => c.id.endsWith('_dup'));
      expect(dup).toBeDefined();
      expect(dup?.startTimeMs).toBe(1000 + 5000);
    });

    it('toggleClipLock toggles isLocked status', () => {
      useStoryEditorStore.getState().addClipToTrack(mockClip);
      expect(useStoryEditorStore.getState().timelineClips[0]!.isLocked).toBe(false);
      useStoryEditorStore.getState().toggleClipLock('clip1');
      expect(useStoryEditorStore.getState().timelineClips[0]!.isLocked).toBe(true);
    });
  });

  describe('Playback Actions', () => {
    it('togglePlayback', () => {
      useStoryEditorStore.getState().togglePlayback();
      expect(useStoryEditorStore.getState().playback.isPlaying).toBe(true);
    });

    it('stopPlayback', () => {
      useStoryEditorStore.getState().togglePlayback();
      useStoryEditorStore.getState().seek(5000);
      useStoryEditorStore.getState().stopPlayback();
      expect(useStoryEditorStore.getState().playback.isPlaying).toBe(false);
      expect(useStoryEditorStore.getState().playback.currentTimeMs).toBe(0);
    });

    it('skipToPreviousClip and skipToNextClip', () => {
      useStoryEditorStore.getState().addClipToTrack({ ...mockClip, id: 'c1', startTimeMs: 1000 });
      useStoryEditorStore.getState().addClipToTrack({ ...mockClip, id: 'c2', startTimeMs: 3000 });
      
      useStoryEditorStore.getState().seek(2000);
      useStoryEditorStore.getState().skipToNextClip();
      expect(useStoryEditorStore.getState().playback.currentTimeMs).toBe(3000);
      
      useStoryEditorStore.getState().seek(2500);
      useStoryEditorStore.getState().skipToPreviousClip();
      expect(useStoryEditorStore.getState().playback.currentTimeMs).toBe(1000);
    });

    it('setZoom clamps values', () => {
      useStoryEditorStore.getState().setZoom(0.01);
      expect(useStoryEditorStore.getState().playback.zoomLevel).toBeCloseTo(1 / 15.0); // MIN_ZOOM
      
      useStoryEditorStore.getState().setZoom(10);
      expect(useStoryEditorStore.getState().playback.zoomLevel).toBe(3.0); // MAX_ZOOM
    });
  });

  describe('loadStory', () => {
    it('loads story and maps generation history', () => {
      const mockStory = {
        id: 'story1',
        title: 'My Story',
        clips: [
          { id: 'sc1', audioSynthesisId: 'g1', gapMs: 1000 },
          { id: 'sc2', audioSynthesisId: 'g2', gapMs: 500 },
          { id: 'sc3', audioSynthesisId: 'g3', gapMs: 0 }, // Missing from history
        ],
      } as any;
      const mockHistory = {
        'g1': { text: 'Hello', outputPath: 'file1.wav', generation: { durationMs: 2000 } },
        'g2': { text: 'World', outputPath: 'file2.wav', generation: { durationMs: 3000 } },
      };
      
      useStoryEditorStore.getState().loadStory(mockStory, mockHistory);
      const clips = useStoryEditorStore.getState().timelineClips;
      
      expect(clips.length).toBe(3);
      // first clip gap 1000 => start at 1000, duration 2000 => ends at 3000
      expect(clips[0]!.startTimeMs).toBe(1000);
      expect(clips[0]!.durationMs).toBe(2000);
      expect(clips[0]!.label).toBe('Hello');
      
      // second clip gap 500 => start at 3000 + 500 = 3500, duration 3000 => ends at 6500
      expect(clips[1]!.startTimeMs).toBe(3500);
      
      // third clip gap 0 => start at 6500, default duration 5000
      expect(clips[2]!.startTimeMs).toBe(6500);
      expect(clips[2]!.durationMs).toBe(5000);
      expect(clips[2]!.label).toBe('Unknown Voice');
    });
  });
});
