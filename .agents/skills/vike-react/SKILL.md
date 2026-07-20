---
name: vike-react
description: Use when building or working with Vike + React + TypeScript SSR/SSG pages — establishes best practices for page creation, data fetching, routing, layouts, and the OmniVox project conventions.
---

# Vike-React (React + TypeScript)

**Core principle:** Build fast, type-safe React applications with Vike's file-based routing, SSR/SSG, and co-located page architecture.

## When to Use This Skill

**Always use when:**
- Creating new Vike + React pages (`.tsx`)
- Configuring `+config.ts` for SSR/SSG/prerender
- Setting up layouts with `+Layout.tsx`
- Implementing `+Loading.tsx` components
- Working with route guards (`+guard.ts`)
- Managing head tags and SEO (`+title.ts`, `+Head.tsx`)
- Organizing co-located page components, hooks, and validations

**Don't use for:**
- Vue projects (use `vike-skills`)
- Non-Vike React apps (use CRA, Next.js, or Remix)

## Documentation Quick Links

- **[reference.md](./reference.md)** — Official API docs & vike-react specifics
- **[examples.md](./examples.md)** — OmniVox project patterns & code examples
- **Official Vike Docs** — https://vike.dev
- **vike-react Docs** — https://vike.dev/vike-react

## OmniVox Project Stack

| Layer | Technology |
|-------|-----------|
| Framework | Vike + React 19 + TypeScript 6 (strict) |
| Styling | Tailwind CSS 4 + daisyUI 5 |
| State (Server) | TanStack React Query 5 |
| State (Client) | Zustand 5 |
| Icons | lucide-react |
| Forms | react-hook-form + zod |
| Desktop | Tauri 2 |
| Build | Vite 8 |
| Testing | Vitest + React Testing Library |

## Development Checklist

When creating a new page:

- [ ] Create `+Page.tsx` — default-exported React component
- [ ] Add `+config.ts` — title, description, SSR/prerender settings
- [ ] Co-locate `(components)/` — page-specific UI components
- [ ] Co-locate `(hooks)/` — page-specific custom hooks
- [ ] Co-locate `(validations)/` — page-specific Zod schemas (if forms)
- [ ] Add `__tests__/+Page.test.tsx` for critical pages
- [ ] Use `usePageContext()` from `vike-react/usePageContext` for routing info
- [ ] Use `navigate()` from `vike/client/router` for programmatic navigation
- [ ] Handle loading and error states

## Essential Requirements

### Every Page Must Have

1. **`+Page.tsx`** — Default-exported React function component
2. **`+config.ts`** — At minimum `title` and `description` for SEO
3. **Proper typing** — Strict TS, no `any`, leverage inference
4. **Error/loading states** — Handle gracefully with daisyUI feedback components

### Every Config Must Have

1. **`title`** — Static string or dynamic via `+title.ts`
2. **`description`** — Meta description for the page
3. **SSR decision** — Explicitly set `ssr: false` for client-only pages (default is SSR on)
4. **`satisfies Config`** — Use the `satisfies` operator with `import type { Config } from 'vike/types'`

### Every Layout Must Have

1. **`children` prop** — `{ children: React.ReactNode }`
2. **Proper scoping** — Place in correct directory for inheritance
3. **No data fetching** — Layouts render structure only; data is per-page

### Page Organization Convention

```
pages/
  feature-name/
    +Page.tsx              # Page component (default export)
    +config.ts             # SEO & rendering config
    (components)/          # Page-scoped UI components
      FeatureCard.tsx
      FeatureEmptyState.tsx
    (hooks)/               # Page-scoped custom hooks
      useFeature.ts
    (validations)/         # Page-scoped Zod schemas
      featureSchema.ts
    @id/                   # Parameterized route
      +Page.tsx
      +config.ts
      edit/
        +Page.tsx
        +config.ts
    __tests__/
      +Page.test.tsx
```

> **Parenthesized directories** `(name)/` are co-located assets — Vike ignores them for routing.

## Core Patterns

### Basic Page

```tsx
// /pages/profiles/+Page.tsx
import { useProfiles } from './(hooks)/useProfiles';
import { ProfileList } from '@/components/Profile/ProfileList';
import { ProfilesEmptyState } from './(components)/ProfilesEmptyState';

export default function ProfilesPage() {
  const { profiles, isLoading } = useProfiles();

  if (!isLoading && profiles.length === 0) return <ProfilesEmptyState />;

  return (
    <div className="max-w-6xl mx-auto">
      <ProfileList profiles={profiles} isLoading={isLoading} />
    </div>
  );
}
```

### Page Config

```typescript
// /pages/profiles/+config.ts
import type { Config } from 'vike/types';

export default {
  title: 'Audio Profiles',
  description: 'Manage your voice cloning profiles.'
} satisfies Config;
```

### Parameterized Route

```tsx
// /pages/profiles/@id/edit/+Page.tsx
import { usePageContext } from 'vike-react/usePageContext';

export default function EditProfilePage() {
  const { routeParams } = usePageContext();
  const profileId = routeParams.id;
  // ...
}
```

### Disabling SSR (Client-Only Page)

```typescript
// /pages/stories/+config.ts
import type { Config } from 'vike/types';

export default {
  ssr: false,
  title: 'Stories',
  description: 'Manage your multi-clip audio sequences.'
} satisfies Config;
```

### Disabling Prerender (Dynamic Page)

```typescript
// /pages/profiles/@id/edit/+config.ts
export default {
  prerender: false,
};
```

### Layout

```tsx
// /pages/+Layout.tsx
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex h-screen w-screen bg-background text-on-background">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-4">
          {children}
        </main>
      </div>
    </QueryClientProvider>
  );
}
```

### Loading Component

```tsx
// /pages/+Loading.tsx
export default {
  layout: LoadingLayout,
  component: LoadingComponent
};

function LoadingLayout() {
  return (
    <div className="flex items-center justify-center w-full h-full min-h-screen">
      <span className="loading loading-spinner loading-lg text-primary" />
    </div>
  );
}

function LoadingComponent() {
  return (
    <div className="flex items-center justify-center p-8 w-full h-full">
      <span className="loading loading-spinner loading-md text-primary" />
    </div>
  );
}
```

### Route Guard

```typescript
// /pages/admin/+guard.ts
import { redirect, render } from 'vike/abort';
import type { PageContext } from 'vike/types';

export function guard(pageContext: PageContext) {
  if (!pageContext.user) throw redirect('/login');
  if (!pageContext.user.isAdmin) throw render(403, 'Admin access required');
}
```

### Programmatic Navigation

```tsx
import { navigate } from 'vike/client/router';

function handleClick(id: string) {
  navigate(`/profiles/${id}/edit`);
}
```

## File Naming Conventions

| File | Purpose |
|------|---------|
| `+Page.tsx` | Page component (default export) |
| `+Layout.tsx` | Layout wrapper (receives `children`) |
| `+Loading.tsx` | Loading indicators (`layout` + `component`) |
| `+config.ts` | Page/directory configuration |
| `+guard.ts` | Route protection |
| `+title.ts` | Dynamic page title |
| `+Head.tsx` | Custom head tags |

### File Suffixes

| Suffix | Runs On |
|--------|---------|
| `.server.ts` | Server only |
| `.client.ts` | Client only |
| `.shared.ts` | Both server and client |

## State Management Strategy

This project uses a clear hierarchy:

1. **Server state** → TanStack React Query (caching, deduplication, refetching)
2. **Global client state** → Zustand stores (app status, audio player, generation queue)
3. **URL state** → `usePageContext()` for route params and pathname
4. **Local state** → `useState` / `useReducer` (default choice)

> **Rule:** Never use React Context for state that TanStack Query or Zustand handles better.

## Data Fetching Pattern

This project does **NOT** use Vike's `+data.ts` hooks for server-side data fetching. Instead:

1. **Pages are prerendered or client-only** — controlled via `+config.ts`
2. **Data is fetched client-side** via TanStack React Query hooks
3. **API calls go to the Tauri Rust backend** via `@tauri-apps/api`

```tsx
// Typical pattern: custom hook using React Query
import { useQuery } from '@tanstack/react-query';
import { invoke } from '@tauri-apps/api/core';

export function useProfiles() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: () => invoke<Profile[]>('list_profiles'),
  });
}
```

## Import Aliases

| Alias | Resolves To |
|-------|------------|
| `@/*` | `./src/*` |
| `@shared/*` | `./shared/*` |

## Red Flags — Stop If You See

- ❌ Using `+data.ts` in this project (we use client-side TanStack Query)
- ❌ Accessing `window`/`document` in SSR code without guarding
- ❌ Missing `satisfies Config` on config exports
- ❌ Using `any` in TypeScript (strict mode is enabled)
- ❌ Importing from `vike-vue` (this is a React project — use `vike-react`)
- ❌ Page components that are NOT default exports
- ❌ Guards that `return` instead of `throw`
- ❌ Layouts without `children` prop
- ❌ Co-located directories without parentheses (e.g., `components/` vs `(components)/`)

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "I'll add config later" | Missing title/description hurts SEO from day one |
| "Guards can return false" | Guards must `throw redirect()` or `throw render()` |
| "I'll use `+data.ts` for API calls" | This project fetches client-side via TanStack Query + Tauri invoke |
| "I can use `useData()`" | Only if `+data.ts` exists — this project doesn't use it |
| "Context is fine for server state" | Use TanStack Query for server state; Zustand for global client state |

## Configuration Inheritance

Vike configs cascade down the directory tree:

```
pages/
  +config.ts          # Root: extends vikeReact, prerender: true
  +Layout.tsx          # Global layout (sidebar, header, providers)
  +Loading.tsx         # Global loading indicators
  profiles/
    +config.ts         # title, description
    +Page.tsx
    @id/
      edit/
        +config.ts     # prerender: false (dynamic route)
        +Page.tsx
  stories/
    +config.ts         # ssr: false (client-only)
    +Page.tsx
    @id/
      +config.ts
      +Page.tsx
```

## Root Config Reference

```typescript
// /pages/+config.ts — the project's root config
import vikeReact from 'vike-react/config';
import type { Config } from 'vike/types';

export default {
  extends: [vikeReact],
  prerender: true,
  meta: {
    description: {
      env: { server: true, client: true }
    }
  }
} satisfies Config;
```

## Quick Workflow

1. **Need API details?** → Check [reference.md](./reference.md)
2. **Need examples?** → Check [examples.md](./examples.md)
3. **Building something?** → Follow the checklist above
4. **Stuck?** → Check official docs at https://vike.dev

## Final Rule

```
Every Vike + React page in OmniVox must have:
1. +Page.tsx — default-exported React component
2. +config.ts — title, description, SSR/prerender settings
3. Co-located (components)/ and (hooks)/ for page-specific code
4. Client-side data fetching via TanStack Query + Tauri invoke
5. Strict TypeScript — no `any`, leverage inference
6. Error and loading states handled gracefully
```

Follow these principles for fast, type-safe React applications within OmniVox.
