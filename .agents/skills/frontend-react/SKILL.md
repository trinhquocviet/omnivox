# Agent Skill: Frontend React

> Patterns and conventions for the React/TypeScript frontend in OmniVox.

---

## Stack

- **React 19** — functional components, hooks
- **TypeScript** (strict) — all application code
- **Vike** — file-based routing, SPA/CSR mode (no SSR)
- **Vite** — build tool (underlying Vike)
- **TanStack Query v5** — server state (API data)
- **Zustand** — global UI state
- **React Hook Form** + **Zod** — forms and validation
- **daisyUI v5** + **Tailwind CSS v4** — UI styling (daisyUI is prioritized; group Tailwind classes by related effect)
- **Tauri JS API** — OS-level commands (file dialogs, recording)

---

## Routing (Vike)

Vike uses file-based routing. Pages live in `src/pages/`.

```
src/pages/
├── index/+Page.tsx          → "/"      (Voice Clone)
├── profiles/+Page.tsx       → "/profiles"
├── profiles/@id/+Page.tsx   → "/profiles/:id"
├── history/+Page.tsx        → "/history"
├── stories/+Page.tsx        → "/stories"
├── stories/@id/+Page.tsx    → "/stories/:id"
├── models/+Page.tsx         → "/models"
└── settings/+Page.tsx       → "/settings"
```

Each page directory can have:
- `+Page.tsx` — the page component
- `+config.ts` — Vike config (title, layout, etc.)

```ts
// src/pages/profiles/+config.ts
export default {
  title: 'Voice Profiles — OmniVox',
}
```

Navigate between pages:
```tsx
import { navigate } from 'vike/client/router';
// or use <a href="/profiles"> — Vike handles SPA navigation automatically
```

---

## API Client Pattern

All API functions are defined in `src/lib/api.ts`. Components never call `fetch()` directly.

```ts
// src/lib/api.ts
const BASE = typeof window !== 'undefined'
  ? (window.__OMNIVOX_API_BASE__ ?? 'http://localhost:4892')
  : 'http://localhost:4892';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/api/v1${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new ApiError(err.error, err.code, res.status);
  }
  return res.json();
}

// Profiles
export const getProfiles = (params?: { language?: string }) =>
  request<ProfilesResponse>(`/profiles${toQuery(params)}`);

export const createProfile = (body: CreateProfileRequest) =>
  request<VoiceProfile>('/profiles', { method: 'POST', body: JSON.stringify(body) });

// Generations
export const submitGeneration = (body: CreateGenerationRequest) =>
  request<GenerationSubmitResponse>('/generations', { method: 'POST', body: JSON.stringify(body) });

export const getGenerations = (params?: GenerationListParams) =>
  request<PaginatedResponse<GenerationHistory>>(`/generations${toQuery(params)}`);
```

---

## TanStack Query Patterns

```tsx
// Listing data
export function useProfiles(language?: string) {
  return useQuery({
    queryKey: ['profiles', { language }],
    queryFn: () => getProfiles({ language }),
  });
}

// Mutations
export function useCreateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
    },
  });
}

// Optimistic updates for generation status
export function useGenerationHistory() {
  return useQuery({
    queryKey: ['generations'],
    queryFn: getGenerations,
    refetchInterval: 3000, // poll while jobs pending
  });
}
```

---

## Zustand Global Store

```ts
// src/lib/store.ts
import { create } from 'zustand';

// Audio Player (global singleton state)
interface AudioPlayerState {
  currentId: string | null;
  status: 'idle' | 'playing' | 'paused';
  progress: number;    // 0–1
  duration: number;    // seconds
  play: (id: string, path: string) => void;
  pause: () => void;
  stop: () => void;
  setProgress: (p: number) => void;
}

export const useAudioStore = create<AudioPlayerState>((set, get) => ({
  currentId: null,
  status: 'idle',
  progress: 0,
  duration: 0,
  play: (id, path) => {
    // Stop any current audio first via Tauri command
    if (get().currentId) invoke('stop_playback');
    invoke('play_audio', { path });
    set({ currentId: id, status: 'playing', progress: 0 });
  },
  pause: () => {
    invoke('pause_playback');
    set({ status: 'paused' });
  },
  stop: () => {
    invoke('stop_playback');
    set({ currentId: null, status: 'idle', progress: 0 });
  },
  setProgress: (progress) => set({ progress }),
}));
```

---

## Tauri IPC From Frontend

```ts
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';

// File picker
export async function pickAudioFile(): Promise<string | null> {
  const path = await open({
    filters: [{ name: 'Audio', extensions: ['wav', 'mp3', 'flac', 'ogg'] }],
  });
  return path as string | null;
}

// Audio recording
export const startRecording = () => invoke<void>('start_recording');
export const stopRecording  = () => invoke<string>('stop_recording');  // returns path
```

---

## Component Patterns

### Page Component

```tsx
// src/pages/profiles/+Page.tsx
import { useProfiles } from '@/hooks/useProfiles';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { ProfileCreateModal } from '@/components/profile/ProfileCreateModal';

export function Page() {
  const { data, isLoading, error } = useProfiles();
  const [showCreate, setShowCreate] = useState(false);

  if (isLoading) return <div className="skeleton h-32 w-full" />;
  if (error) return <div className="alert alert-error">{error.message}</div>;

  return (
    <div className="p-6">
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-bold">Voice Profiles</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          New Profile
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.data.map(p => (
          <ProfileCard key={p.id} profile={p} />
        ))}
      </div>
      {showCreate && <ProfileCreateModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
```

### Form Component

```tsx
// src/components/generation/GenerationForm.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSubmitGeneration } from '@/hooks/useGenerations';

const schema = z.object({
  profileId: z.string().optional(),
  text: z.string().min(1, 'Text is required'),
  language: z.string().min(1),
  refAudioPath: z.string().min(1),
  refText: z.string().optional(),
  instruct: z.string().optional(),
  engine: z.string().default('omnivoice'),
});

type FormData = z.infer<typeof schema>;

export function GenerationForm() {
  const { mutate, isPending } = useSubmitGeneration();
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { engine: 'omnivoice' },
  });

  const onSubmit = (data: FormData) => {
    mutate(data, {
      onSuccess: () => {
        reset({ engine: 'omnivoice' }); // reset form, keep engine
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <textarea
        {...register('text')}
        className="textarea textarea-bordered w-full"
        placeholder="Enter text to synthesize..."
        rows={4}
      />
      {errors.text && <p className="text-error text-sm">{errors.text.message}</p>}

      <button type="submit" className="btn btn-primary w-full" disabled={isPending}>
        {isPending ? <span className="loading loading-spinner" /> : 'Generate'}
      </button>
    </form>
  );
}
```

---

## Audio Player Hook

```ts
// src/hooks/useAudioPlayer.ts
import { useAudioStore } from '@/lib/store';

export function useAudioPlayer(generationId: string) {
  const { currentId, status, progress, play, stop } = useAudioStore();
  const isPlaying = currentId === generationId && status === 'playing';

  const toggle = (audioPath: string) => {
    if (isPlaying) {
      stop();
    } else {
      play(generationId, audioPath);
    }
  };

  return { isPlaying, progress: isPlaying ? progress : 0, toggle };
}
```

---

## daisyUI Component Reference

**Styling Rules:**
1. Prioritize daisyUI component classes over Tailwind utility classes.
2. Group utility classes by module name or related functionality (e.g., `flex grow shrink-1` instead of mixing with colors like `flex bg-white grow`). Group width/height together.

```tsx
// Common components used throughout the app

// Buttons
<button className="btn btn-primary">Primary</button>
<button className="btn btn-ghost btn-sm">Small Ghost</button>
<button className="btn btn-error btn-outline">Delete</button>
<button className="btn btn-primary" disabled><span className="loading loading-spinner loading-sm" /></button>

// Cards
<div className="card bg-base-100 shadow-md">
  <div className="card-body">
    <h2 className="card-title">Title</h2>
    <p>Content</p>
    <div className="card-actions justify-end">
      <button className="btn btn-primary">Action</button>
    </div>
  </div>
</div>

// Badges
<span className="badge badge-primary">en</span>
<span className="badge badge-success">completed</span>
<span className="badge badge-warning">pending</span>
<span className="badge badge-error">failed</span>

// Modal
<dialog id="my_modal" className="modal">
  <div className="modal-box">
    <h3 className="text-lg font-bold">Title</h3>
    <p>Content</p>
    <div className="modal-action">
      <form method="dialog"><button className="btn">Close</button></form>
    </div>
  </div>
</dialog>

// Form fields
<input type="text" className="input input-bordered w-full" />
<select className="select select-bordered w-full">
  <option>Option</option>
</select>
<textarea className="textarea textarea-bordered w-full" />

// Alerts
<div className="alert alert-error"><span>Error message</span></div>
<div className="alert alert-success"><span>Success!</span></div>

// Loading
<span className="loading loading-spinner" />
<div className="skeleton h-4 w-full" />

// Progress
<progress className="progress progress-primary w-full" value={60} max={100} />
```

---

## TypeScript Types

```ts
// src/types/index.ts
export interface VoiceProfile {
  id: string;
  title: string;
  description: string | null;
  language: string;
  refAudioPath: string;
  refText: string | null;
  instruct: string | null;
  defaultEngine: string;
  createdAt: string;
  updatedAt: string;
}

export type GenerationStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface GenerationHistory {
  id: string;
  profileId: string | null;
  profileSnapshot: ProfileSnapshot;
  text: string;
  language: string;
  engine: string;
  status: GenerationStatus;
  outputPath: string | null;
  errorMessage: string | null;
  durationMs: number | null;
  createdAt: string;
  completedAt: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
}
```

Note: Rust uses `snake_case`, TypeScript uses `camelCase`. The API client in `api.ts` handles the conversion using a `toCamel` transform on all responses.

---

## Imports & Path Aliases

- **Absolute Paths over Relative**: NEVER use deep relative paths (`../`) to import out of the current folder.
- Always use the `@/` path alias configured in `vite.config.ts` to reference the `src/` directory.
  - ❌ `import { Profile } from '../../types/voice-clone';`
  - ✅ `import { Profile } from '@/types/voice-clone';`
