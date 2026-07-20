# OmniVox — Unit Testing Workflow


## 1. Toolchain & Dependencies

### Stack

| Tool | Version | Purpose |
|---|---|---|
| **Vitest** | `^2.x` | Test runner (Vite-native, ESM-first) |
| **jsdom** | `^24.x` | Browser environment simulation |
| **@testing-library/react** | `^16.x` | Component rendering & queries |
| **@testing-library/jest-dom** | `^6.x` | DOM matchers (`toBeInTheDocument`, etc.) |
| **@testing-library/user-event** | `^14.x` | Realistic user interactions |
| **@vitest/coverage-v8** | `^2.x` | Code coverage via V8 |

### Install Command

```bash
pnpm add -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @vitest/coverage-v8
```

---

## 2. Configuration

### `vitest.config.ts` (project root)

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      thresholds: {
        statements: 80,
        branches: 75,
        functions: 80,
        lines: 80,
      },
      exclude: [
        'node_modules/**',
        'tests/**',
        '**/*.d.ts',
        'src/pages/**',      // Page shells are thin wrappers
        'vitest.config.ts',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@tauri-apps/api/core': path.resolve(__dirname, './tests/__mocks__/tauri.ts'),
      '@tauri-apps/plugin-dialog': path.resolve(__dirname, './tests/__mocks__/tauri-dialog.ts'),
      '@tauri-apps/plugin-fs': path.resolve(__dirname, './tests/__mocks__/tauri-fs.ts'),
    },
  },
});
```

> [!IMPORTANT]
> The `@tauri-apps/*` aliases are **critical**. Without them, any component that imports Tauri APIs will crash in jsdom. We redirect those imports to lightweight mocks.

### `package.json` scripts

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "test:ui": "vitest --ui"
  }
}
```

---

## 3. Test Setup & Global Mocks

### `tests/setup.ts`

```ts
import '@testing-library/jest-dom';
import { vi } from 'vitest';

// ─── Tauri IPC Mock ──────────────────────────────────────────────────
// Already aliased in vitest.config.ts, but provide a global fallback:
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

// ─── Web Audio API ───────────────────────────────────────────────────
class MockAudioContext {
  currentTime = 0;
  state = 'running' as const;
  destination = {};
  sampleRate = 44100;
  async resume() {}
  async suspend() {}
  async close() {}
  createBufferSource() {
    return {
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      disconnect: vi.fn(),
    };
  }
  async decodeAudioData(_ab: ArrayBuffer) {
    return {
      length: 44100, numberOfChannels: 1, sampleRate: 44100, duration: 1,
      getChannelData: () => new Float32Array(44100).fill(0.5),
    };
  }
}

class MockOfflineAudioContext extends MockAudioContext {
  constructor(public channels: number, public length: number, public sampleRate: number) {
    super();
  }
  async startRendering() {
    return {
      length: this.length, numberOfChannels: this.channels,
      sampleRate: this.sampleRate, duration: this.length / this.sampleRate,
      getChannelData: () => new Float32Array(this.length).fill(0.3),
    };
  }
}

// @ts-ignore
global.AudioContext = MockAudioContext;
// @ts-ignore
global.OfflineAudioContext = MockOfflineAudioContext;

// ─── Browser APIs ────────────────────────────────────────────────────
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

global.requestAnimationFrame = vi.fn((cb) => { cb(0); return 0; });
global.cancelAnimationFrame = vi.fn();

// ─── Blob.arrayBuffer polyfill (jsdom) ───────────────────────────────
if (!Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function (): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(this);
    });
  };
}
```

### `tests/__mocks__/tauri.ts`

```ts
import { vi } from 'vitest';
export const invoke = vi.fn();
```

### `tests/__mocks__/tauri-dialog.ts`

```ts
import { vi } from 'vitest';
export const open = vi.fn();
export const save = vi.fn();
```

### `tests/__mocks__/tauri-fs.ts`

```ts
import { vi } from 'vitest';
export const readTextFile = vi.fn();
export const writeTextFile = vi.fn();
```

---

## 4. Test Directory Structure

Our primary pattern is to **colocate tests directly next to their source files** in `src/` to make file discovery intuitive. 

However, the `tests/` directory is also configured to run test files. You can place tests in `tests/` for cases where colocation isn't appropriate (e.g., broad integration tests, cross-module workflows, or complex setups). The global mock and setup files also live in `tests/`:

```
tests/
├── setup.ts                          # Global setup & mocks
└── __mocks__/                        # Module-level mocks
    ├── tauri.ts
    ├── tauri-dialog.ts
    └── tauri-fs.ts

src/
├── stores/
│   ├── audioPlayerStore.ts
│   └── audioPlayerStore.test.ts
│
├── hooks/
│   ├── useAppStatus.ts
│   ├── useAppStatus.test.ts
│   ├── useStoryEditorStore.ts
│   └── useStoryEditorStore.test.ts
│
├── utils/
│   ├── timeline.ts
│   └── timeline.test.ts
│
└── components/
    ├── common/
    │   ├── GeneratedVoiceCard.tsx
    │   └── GeneratedVoiceCard.test.tsx
    ├── GlobalAudioPlayer/
    │   ├── index.tsx
    │   └── GlobalAudioPlayer.test.tsx
```

---

## 5. Testing Layers & Strategy

### Layer 1 — Pure Functions (utils)

**Target:** [timeline.ts](file:///Users/viettrinh/project/trinhquocviet/omnivox/src/utils/timeline.ts)

**Pattern:** Direct import → call → assert. No mocks needed.

```ts
// src/utils/timeline.test.ts
import { describe, it, expect } from 'vitest';
import {
  getPxPerMs, getClipLeftPx, getClipWidthPx,
  getTimeFromX, snapToGrid, formatTimecode,
  getTimelineWidthPx,
  BASE_PX_PER_SEC, DEFAULT_ZOOM_LEVEL
} from './timeline';

describe('getPxPerMs', () => {
  it('returns correct px/ms at zoom 1.0', () => {
    expect(getPxPerMs(1.0)).toBeCloseTo(BASE_PX_PER_SEC / 1000);
  });

  it('scales linearly with zoom', () => {
    expect(getPxPerMs(2.0)).toBeCloseTo(getPxPerMs(1.0) * 2);
  });
});

describe('formatTimecode', () => {
  it('formats 0 as 00:00.000', () => {
    expect(formatTimecode(0)).toBe('00:00.000');
  });

  it('formats 61500 as 01:01.500', () => {
    expect(formatTimecode(61500)).toBe('01:01.500');
  });

  it('handles negative input gracefully', () => {
    expect(formatTimecode(-100)).toBe('00:00.000');
  });

  it('handles NaN', () => {
    expect(formatTimecode(NaN)).toBe('00:00.000');
  });
});

describe('snapToGrid', () => {
  it('snaps to nearest 100ms by default', () => {
    expect(snapToGrid(150)).toBe(200);
    expect(snapToGrid(149)).toBe(100);
  });

  it('custom grid size works', () => {
    expect(snapToGrid(250, 500)).toBe(500);
  });
});

describe('getTimelineWidthPx', () => {
  it('returns padding width when no clips', () => {
    expect(getTimelineWidthPx([], 1.0)).toBeCloseTo(
      getClipWidthPx(30000, 1.0) // 30s default padding
    );
  });
});
```

> [!TIP]
> Pure function tests should be written **first**. They run the fastest, have zero setup cost, and cover the most critical math logic.

---

### Layer 2 — Zustand Stores

**Targets:**
- [audioPlayerStore.ts](file:///Users/viettrinh/project/trinhquocviet/omnivox/src/stores/audioPlayerStore.ts)
- [useStoryEditorStore.ts](file:///Users/viettrinh/project/trinhquocviet/omnivox/src/hooks/useStoryEditorStore.ts)

**Pattern:** Use `store.getState()` and `store.setState()` directly (no React rendering needed).

```ts
// src/stores/audioPlayerStore.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { useAudioPlayerStore } from './audioPlayerStore';

function resetStore() {
  useAudioPlayerStore.setState({
    isVisible: false,
    isPlaying: false,
    audioUrl: null,
    title: null,
    autoClose: false,
  });
}

describe('AudioPlayerStore', () => {
  beforeEach(resetStore);

  describe('showPlayer', () => {
    it('sets audioUrl, title, and isVisible', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'My Audio');
      const state = useAudioPlayerStore.getState();
      expect(state.audioUrl).toBe('blob:test');
      expect(state.title).toBe('My Audio');
      expect(state.isVisible).toBe(true);
    });

    it('auto-starts playback when option is set', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'Audio', { autoStart: true });
      expect(useAudioPlayerStore.getState().isPlaying).toBe(true);
    });

    it('does not auto-start by default', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'Audio');
      expect(useAudioPlayerStore.getState().isPlaying).toBe(false);
    });
  });

  describe('hidePlayer', () => {
    it('resets visibility and playback', () => {
      useAudioPlayerStore.getState().showPlayer('blob:test', 'Audio', { autoStart: true });
      useAudioPlayerStore.getState().hidePlayer();
      const state = useAudioPlayerStore.getState();
      expect(state.isVisible).toBe(false);
      expect(state.isPlaying).toBe(false);
    });
  });

  describe('togglePlay', () => {
    it('toggles isPlaying state', () => {
      expect(useAudioPlayerStore.getState().isPlaying).toBe(false);
      useAudioPlayerStore.getState().togglePlay();
      expect(useAudioPlayerStore.getState().isPlaying).toBe(true);
      useAudioPlayerStore.getState().togglePlay();
      expect(useAudioPlayerStore.getState().isPlaying).toBe(false);
    });
  });
});
```

> [!IMPORTANT]
> **Key pattern from audio-editor:** Always call `resetStore()` in `beforeEach` to prevent state leakage between tests. Zustand stores are singletons — state persists across tests unless explicitly reset.

---

### Layer 3 — Custom Hooks (TanStack Query / Effects)

**Pattern:** Use `renderHook` from `@testing-library/react`. Wrap in a `QueryClientProvider` for hooks that use TanStack Query.

```ts
// src/hooks/useGenerationHistory.test.ts (sketch)
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useGenerationHistory } from './useGenerationHistory';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('useGenerationHistory', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns empty array initially while loading', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true, json: () => Promise.resolve([]),
    }));
    const { result } = renderHook(() => useGenerationHistory(), {
      wrapper: createWrapper(),
    });
    expect(result.current.data ?? []).toEqual([]);
  });
});
```

---

### Layer 4 — React Components

**Pattern:** `render` + `screen` queries + `fireEvent` or `userEvent`.

```ts
// src/components/GlobalAudioPlayer/GlobalAudioPlayer.test.tsx (sketch)
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GlobalAudioPlayer } from './GlobalAudioPlayer';
import { useAudioPlayerStore } from '@/stores/audioPlayerStore';

describe('GlobalAudioPlayer', () => {
  beforeEach(() => {
    useAudioPlayerStore.setState({
      isVisible: false,
      isPlaying: false,
      audioUrl: null,
      title: null,
      autoClose: false,
    });
  });

  it('does not render when isVisible=false', () => {
    render(<GlobalAudioPlayer />);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('renders player when isVisible=true', () => {
    useAudioPlayerStore.setState({ isVisible: true, audioUrl: 'blob:test', title: 'Test' });
    render(<GlobalAudioPlayer />);
    expect(screen.getByText('Test')).toBeInTheDocument();
  });
});
```

---

## 6. Priority Order (What to Test First)

Based on risk analysis of the OmniVox codebase:

| Priority | Target | Reason |
|---|---|---|
| 🔴 P0 | `src/utils/timeline.ts` | Pure math — zero-cost tests, high correctness need |
| 🔴 P0 | `src/hooks/useStoryEditorStore.ts` | Complex state machine with 15+ actions (split, trim, move, zoom, duplicate). Bugs here cascade to the entire story editor. |
| 🟡 P1 | `src/stores/audioPlayerStore.ts` | Shared singleton, drives the global player. |
| 🟡 P1 | `src/hooks/useGenerationQueue.ts` | Manages SSE + polling for generation status. |
| 🟢 P2 | `src/hooks/useEngineStore.ts` | Simple fetcher, lower risk. |
| 🟢 P2 | `src/hooks/useUIStore.ts` | Trivial boolean toggling. |
| 🟢 P2 | `src/components/common/GeneratedVoiceCard.tsx` | Reusable card, used across history + stories. |
| ⚪ P3 | `src/components/GlobalAudioPlayer/index.tsx` | Depends on `<audio>` element behavior in jsdom. |
| ⚪ P3 | Page-level components | Thin orchestration shells — integration-tested better via E2E. |

---

## 7. Execution Phases

### Phase 1 — Foundation (Day 1)

- [x] Install vitest + testing-library dependencies
- [x] Create `vitest.config.ts` at project root
- [x] Create `tests/setup.ts` with global mocks
- [x] Create `tests/__mocks__/` for Tauri API stubs
- [x] Add `test` / `test:watch` / `test:coverage` scripts to `package.json`
- [x] Verify green run: `pnpm test` (0 tests found, 0 failures)

### Phase 2 — Pure Functions (Day 1-2)

- [x] `src/utils/timeline.test.ts` — All 7 exported functions
- [x] Verify coverage > 90% for `src/utils/timeline.ts`

### Phase 3 — Zustand Stores (Day 2-3)

- [x] `src/stores/audioPlayerStore.test.ts` — 5 actions
- [x] `src/hooks/useStoryEditorStore.test.ts` — All 15+ actions
  - `loadStory`, `addClipToTrack`, `moveClip`, `removeClip`
  - `trimClipStart`, `trimClipEnd`, `splitClipAtTime`
  - `duplicateClip`, `toggleClipLock`
  - `togglePlayback`, `stopPlayback`, `replayFromStart`, `seek`, `setZoom`
  - `skipToPreviousClip`, `skipToNextClip`
  - `addTrack`, `removeTrack`

### Phase 4 — Hooks (Day 3-4)

- [x] `src/hooks/useGenerationQueue.test.ts`
- [x] `src/hooks/useStoriesQuery.test.tsx`
- [x] `src/hooks/useStoryDetailQuery.test.tsx`
- [x] `src/hooks/useEngineStore.test.ts`
- [x] `src/hooks/useUIStore.test.ts`

### Phase 5 — Components (Day 4-5)

- [x] `src/components/common/GeneratedVoiceCard.test.tsx`
- [x] `src/components/GlobalAudioPlayer/GlobalAudioPlayer.test.tsx`

---

## 8. Coverage Thresholds

| Metric | Target | Actual Achieved |
|---|---|---|
| **Statements** | ≥ 80% | 88.33% |
| **Branches** | ≥ 75% | 75.28% |
| **Functions** | ≥ 80% | 88.81% |
| **Lines** | ≥ 80% | 91.71% |

Enforced in `vitest.config.ts` → CI will fail if thresholds are not met.

---

## 9. Best Practices (Learned from audio-editor)

### ✅ DO

1. **Reset Zustand stores in `beforeEach`** — stores are singletons; state bleeds between tests.
2. **Use factory helpers** — e.g. `makeClip()`, `makeResource()` to build test data with sensible defaults and override-able fields.
3. **Test edge cases explicitly** — negative inputs, unknown IDs, boundary values (max zoom, 0-length clips, etc.).
4. **Separate rendering from logic** — test stores and hooks independently from their consuming components.
5. **Mock at the boundary** — mock `fetch`, Tauri `invoke`, `AudioContext` — not internal functions.

### ❌ DON'T

1. **Don't test implementation details** — test behavior, not internal variable names.
2. **Don't mock Zustand** — use `store.setState()` / `store.getState()` directly.
3. **Don't skip `beforeEach` resets** — even "read-only" tests can be affected by prior mutations.
4. **Don't write snapshot tests for stores/hooks** — they add noise and break on any refactor.

---

## 10. CI Integration

```yaml
# .github/workflows/test.yml
name: Unit Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm test:coverage
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: coverage-report
          path: coverage/
```

---

## References


- **Vitest docs:** https://vitest.dev
- **Testing Library React:** https://testing-library.com/docs/react-testing-library/intro

---

## 11. Backend (Rust) Testing Workflow

OmniVox utilizes `cargo test` natively for validating the `src-tauri` backend layer. The Rust tests are designed to be fast, isolated, and focused on core logic and database interactions.

### Architecture

| Component | Strategy | Details |
|---|---|---|
| **Repositories (`db/repos/*`)** | In-Memory SQLite | We use a dedicated `test_utils::init_test_db()` helper that spins up an ephemeral SQLite database (`sqlite::memory:`) and runs all `sqlx` migrations before each test. This ensures exact schema matching without polluting a local file database. |
| **Services (`services/*`)** | Unit Tests | Pure Rust logic (e.g. WAV parsing, payload formatting, audio duration calculation) is tested with standard `assert_eq!` blocks. |

### Test Structure
Rust unit tests are conventionally placed at the bottom of the source file they are testing inside a `#[cfg(test)] mod tests` block.

```rust
// src-tauri/src/db/repos/story_repo.rs

pub async fn create(...) -> Result<Story> { ... }

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::test_utils::init_test_db;

    #[tokio::test]
    async fn test_story_crud() -> anyhow::Result<()> {
        let pool = init_test_db().await?;
        // Run tests with isolated pool
        Ok(())
    }
}
```

### Running Tests
To run the backend test suite:

```bash
cd src-tauri
cargo test
```

### Best Practices (Rust)
1. **Always use `init_test_db()`** for repository tests to prevent side effects across tests or local environment contamination.
2. **Handle Constraints Explicitly:** Be mindful of Foreign Key (`FOREIGN KEY`) and Unique (`UNIQUE`) constraints when mocking records in the database. Ensure prerequisite parent records are created during test setup.
3. **Prefer `#[tokio::test]`** since almost all of our backend stack (SQLx, reqwest, Poem) is async.
