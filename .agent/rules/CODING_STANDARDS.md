# Coding Standards & Conventions

> Rules, patterns, and guidelines for writing code in OmniVox. All contributors and AI agents must follow these.

---

## 1. General Principles

- **Explicit over implicit**: prefer clear, readable code over clever shortcuts
- **Error handling is not optional**: every fallible operation must handle the error path
- **No dead code**: remove or comment with `// TODO:` any unused code before merging
- **Single responsibility**: functions and components do one thing well
- **Consistency over personal preference**: follow the patterns already established in the codebase

---

## 2. Rust Standards

### Toolchain
- Rust edition: **2021**
- Minimum supported Rust version (MSRV): **1.85.0**
- Formatter: `rustfmt` (run `cargo fmt` before every commit)
- Linter: `clippy` (zero warnings policy — run `cargo clippy -- -D warnings`)

### Error Handling

Use `thiserror` for domain errors, `anyhow` for service/command layer.

```rust
// ✅ CORRECT — domain errors with thiserror
#[derive(Debug, thiserror::Error)]
pub enum ProfileError {
    #[error("Profile not found: {id}")]
    NotFound { id: String },
    #[error("Invalid audio file: {path}")]
    InvalidAudio { path: String },
    #[error("Database error: {0}")]
    Database(#[from] sqlx::Error),
}

// ✅ CORRECT — service layer with anyhow
pub async fn create_profile(req: CreateProfileReq) -> anyhow::Result<VoiceProfile> {
    let profile = profile_repo::create(&pool, &req).await
        .context("Failed to create voice profile")?;
    Ok(profile)
}

// ❌ WRONG — .unwrap() in application code
let profile = profile_repo::get(&pool, &id).await.unwrap();
```

**Rules:**
- Never use `.unwrap()` in service or handler code — only in tests or one-time initialization with a comment
- Always use `?` propagation over `.expect()` in non-critical paths
- All Poem handler errors must serialize to the `{ "error": "...", "code": "..." }` JSON shape

### Async

- All I/O operations must be async (`tokio`)
- Blocking operations (CPU-heavy inference setup) must use `tokio::task::spawn_blocking`
- Long-running inference uses `tokio::spawn` with a cancellation token

```rust
// ✅ CORRECT — blocking CPU work on blocking thread pool
let model = tokio::task::spawn_blocking(|| {
    load_model_weights("/path/to/model")
}).await??;

// ✅ CORRECT — cancellable async task
let cancel = CancellationToken::new();
let token = cancel.clone();
tokio::spawn(async move {
    tokio::select! {
        result = run_inference(&req) => handle_result(result),
        _ = token.cancelled() => { /* cleanup */ }
    }
});
```

### Naming

| Item | Convention | Example |
|---|---|---|
| Types, structs, enums | `PascalCase` | `VoiceProfile` |
| Functions, methods | `snake_case` | `create_profile` |
| Constants | `SCREAMING_SNAKE_CASE` | `MAX_RECORDING_SECS` |
| Modules | `snake_case` | `profile_repo` |
| Tauri commands | `snake_case` | `start_recording` |

### Module Organization

```rust
// api/profiles.rs — keep handlers thin; logic in services
#[handler]
pub async fn create_profile(
    state: Data<&AppState>,
    Json(req): Json<CreateProfileRequest>,
) -> poem::Result<Json<ProfileResponse>> {
    let profile = state.profile_service
        .create(req.into())
        .await
        .map_err(|e| poem::Error::from_status(StatusCode::BAD_REQUEST))?;
    Ok(Json(profile.into()))
}
```

---

## 3. TypeScript / React Standards

### Toolchain
- TypeScript: strict mode (`"strict": true` in `tsconfig.json`)
- Formatter: **Prettier** (config in `.prettierrc`)
- Linter: **ESLint** with `@typescript-eslint/recommended`
- Component framework: **React 19** with functional components only (no class components)

### TypeScript Config

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx"
  }
}
```

### Component Patterns

```tsx
// ✅ CORRECT — typed props, named export, no default export
interface ProfileCardProps {
  profile: VoiceProfile;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ProfileCard({ profile, onEdit, onDelete }: ProfileCardProps) {
  return (
    <div className="card bg-base-100 shadow-md">
      <div className="card-body">
        <h2 className="card-title">{profile.title}</h2>
        <div className="badge badge-primary">{profile.language}</div>
      </div>
    </div>
  );
}

// ❌ WRONG — avoid default exports for components
export default function ProfileCard(props: any) { ... }
```

### Naming

| Item | Convention | Example |
|---|---|---|
| Components | `PascalCase` | `ProfileCard` |
| Hooks | `camelCase` prefixed `use` | `useAudioPlayer` |
| Utility functions | `camelCase` | `formatDuration` |
| Types / Interfaces | `PascalCase` | `VoiceProfile` |
| Constants | `SCREAMING_SNAKE_CASE` | `MAX_RECORDING_MS` |
| Files (components) | `PascalCase.tsx` | `ProfileCard.tsx` |
| Files (hooks/utils) | `camelCase.ts` | `useAudioPlayer.ts` |

### Conditional Rendering & Styling

- **Conditional Classes**: Prioritize using the `clsx` library for handling conditional CSS class names. Do not use complex template literals or manual string concatenation for dynamic classes.
- **Ternary Operator Formatting**: Limit the use of conditional ternary operators to short, highly readable logic. Format them in one of two ways:
  - **Single-line:** `const classes = condition === "true" ? "active bg-white text-red" : "bg-gray text-white";`
  - **Three-line:**
    ```ts
    const classes = condition === "true"
      ? "active bg-white text-red"
      : "bg-gray text-white";
    ```
- **JSX/HTML Conditional Extraction**: If the HTML/JSX inside a condition exceeds **6 lines**, you must not inline it. Extract the markup for each branch into separate helper functions (e.g., `renderActiveState()` and `renderInactiveState()`). Use a simple ternary operator in the main component's return statement to execute these functions: `return condition ? renderActiveState() : renderInactiveState();`.

### Data Fetching

Use **TanStack Query** for all server state. No direct `fetch` calls in components.

```tsx
// ✅ CORRECT
import { useQuery } from '@tanstack/react-query';
import { getProfiles } from '@/lib/api';

export function ProfilesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['profiles'],
    queryFn: getProfiles,
  });
  // ...
}

// ❌ WRONG — useEffect + useState for data fetching
const [profiles, setProfiles] = useState([]);
useEffect(() => {
  fetch('/api/v1/profiles').then(r => r.json()).then(setProfiles);
}, []);
```

### Forms

Use **React Hook Form** for all forms with Zod validation.

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  title: z.string().min(1).max(100),
  language: z.string(),
  refAudioPath: z.string().min(1),
});

type FormData = z.infer<typeof schema>;

export function ProfileForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });
  // ...
}
```

### State Management

```
Decision tree:
  Is it server data (fetched from API)? → TanStack Query
  Is it global UI state (audio player, sidebar)?  → Zustand
  Is it form state? → React Hook Form
  Is it local to one component? → useState / useReducer
```

**Zustand store pattern:**
```ts
// lib/store.ts
import { create } from 'zustand';

interface AudioPlayerState {
  currentId: string | null;
  status: 'idle' | 'playing' | 'paused';
  setPlaying: (id: string) => void;
  stop: () => void;
}

export const useAudioStore = create<AudioPlayerState>((set) => ({
  currentId: null,
  status: 'idle',
  setPlaying: (id) => set({ currentId: id, status: 'playing' }),
  stop: () => set({ currentId: null, status: 'idle' }),
}));
```

---

## 4. CSS / Styling Standards

- Use **Tailwind CSS v4** utility classes
- Use **daisyUI v5** component classes for standard UI elements (buttons, cards, badges, modals)
- Custom CSS is written only when Tailwind + daisyUI cannot achieve the result
- No inline `style={{}}` props except for dynamic values (e.g., animation `width` for progress bars)
- Theme: respect daisyUI theme tokens (`bg-base-100`, `text-base-content`, `primary`, etc.)

```tsx
// ✅ CORRECT
<button className="btn btn-primary btn-sm">Generate</button>
<div className="card bg-base-100 shadow-md rounded-lg">

// ❌ WRONG — arbitrary colors that break theming
<button className="bg-blue-600 text-white px-4 py-2">Generate</button>
```

---

## 5. File & Import Conventions

- Use `@/` path alias for `src/` imports
- Group imports: external → internal modules → types → styles

```ts
// ✅ CORRECT import order
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { invoke } from '@tauri-apps/api/core';

import { ProfileCard } from '@/components/profile/ProfileCard';
import { getProfiles } from '@/lib/api';

import type { VoiceProfile } from '@/types';
```

---

## 6. Git & Commit Standards

### Branch Naming
```
feature/voice-profiles-recording
fix/generation-queue-cancel
chore/update-tauri-deps
docs/add-api-spec
```

### Commit Messages (Conventional Commits)
```
feat: add audio recording to voice profile form
fix: prevent duplicate generation submissions
chore: upgrade any-tts to 0.2.0
docs: update architecture diagram
refactor: extract audio player to separate hook
test: add profile service unit tests
```

### Pre-commit Checks
Run automatically via `cargo husky` (Rust) and `lint-staged` (JS):
- `cargo fmt --check`
- `cargo clippy -- -D warnings`
- `eslint --fix`
- `prettier --write`

---

## 7. Testing Standards

### Rust Tests
```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_create_profile() {
        let pool = create_test_db().await;
        let req = CreateProfileRequest {
            title: "Test Voice".into(),
            language: "en".into(),
            // ...
        };
        let profile = profile_repo::create(&pool, &req).await.unwrap();
        assert_eq!(profile.title, "Test Voice");
    }
}
```

- Use `sqlx::test` attribute for database tests (handles test isolation)
- Mock `any-tts` engine calls in service tests using a trait object

### React Tests
- Use **Vitest** + **@testing-library/react**
- Test component behavior, not implementation details
- Mock API calls with `msw` (Mock Service Worker)

```tsx
// ProfileCard.test.tsx
import { render, screen } from '@testing-library/react';
import { ProfileCard } from './ProfileCard';
import { mockProfile } from '@/test/fixtures';

it('renders profile title', () => {
  render(<ProfileCard profile={mockProfile} onEdit={vi.fn()} onDelete={vi.fn()} />);
  expect(screen.getByText('My Voice')).toBeInTheDocument();
});
```

---

## 8. Environment Variables

```bash
# .env.example
VITE_API_BASE=http://localhost:4892    # Poem server base URL (dev only)
VITE_APP_VERSION=$npm_package_version
```

Never commit `.env` files. The production API base is determined at runtime by Tauri (injected as a global before WebView loads).
