# Vike + React Examples (OmniVox Patterns)

Practical patterns and code examples from the OmniVox project using Vike + React + TypeScript.

## Official Examples

- **Vike Examples**: https://github.com/vikejs/vike/tree/main/examples
- **vike-react Examples**: https://github.com/vikejs/vike-react/tree/main/examples

---

## Pattern 1: Root Config (Project Foundation)

The root `+config.ts` extends `vike-react` and sets project-wide defaults.

```typescript
// /src/pages/+config.ts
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

## Pattern 2: Root Layout (Providers + Shell)

The root layout wraps the entire app with providers, global UI (sidebar, header), and styling.

```tsx
// /src/pages/+Layout.tsx
import React, { useState, useEffect } from 'react';
import clsx from 'clsx';
import { usePageContext } from 'vike-react/usePageContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { Sidebar } from '@/pages/(components)/Sidebar';
import { GlobalAudioPlayer } from '@/components/GlobalAudioPlayer';
import { PageHeader } from '@/pages/(components)/PageHeader';

import '../styles/global.css';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const pageContext = usePageContext();
  const urlPathname = pageContext.urlPathname;

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex h-screen w-screen font-sans bg-background text-on-background">
        <div className="flex w-full h-full overflow-hidden bg-background relative">
          <Sidebar urlPathname={urlPathname} />
          <div className="flex-1 flex flex-col min-w-0 bg-transparent z-0 relative">
            <main className="flex-1 overflow-y-auto p-4">
              <PageHeader />
              {children}
            </main>
            <GlobalAudioPlayer />
          </div>
        </div>
      </div>
      <Toaster position="bottom-center" toastOptions={{ className: '!bg-base-200 !text-base-content' }} />
    </QueryClientProvider>
  );
}
```

## Pattern 3: Loading Component

Vike-react's `+Loading.tsx` supports two exports: `layout` (full-page) and `component` (in-page).

```tsx
// /src/pages/+Loading.tsx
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

## Pattern 4: List Page with Co-located Hooks

A typical list page with custom hook, empty state, and portal-based header actions.

### File Structure

```
pages/
  profiles/
    +Page.tsx
    +config.ts
    (components)/
      ProfilesEmptyState.tsx
    (hooks)/
      useProfiles.ts
```

### Config

```typescript
// /src/pages/profiles/+config.ts
import type { Config } from 'vike/types';

export default {
  title: 'Audio Profiles',
  description: 'Manage your voice cloning profiles.'
} satisfies Config;
```

### Page

```tsx
// /src/pages/profiles/+Page.tsx
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'vike/client/router';
import { Plus } from 'lucide-react';
import { ProfileList } from '@/components/Profile/ProfileList';
import { ProfilesEmptyState } from './(components)/ProfilesEmptyState';
import { useProfiles } from './(hooks)/useProfiles';
import { LoadMoreButton } from '@/components/common/LoadMoreButton';

export default function ProfilesPage() {
  const { profiles, isLoading, hasMore, loadMore, handleDeleteProfile } = useProfiles();

  const handleEdit = (profile: Profile) => {
    navigate(`/profiles/${profile.id}/edit`);
  };

  // Portal-mount header actions after client hydration
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const headerActions = mounted && document.getElementById('header-actions')
    ? createPortal(
      <div className="flex items-center gap-4">
        <button
          className="btn btn-primary rounded-full shadow-md shadow-primary/20"
          onClick={() => { window.location.href = '/profiles/new'; }}
        >
          <Plus className="w-4" /> Add Profile
        </button>
      </div>,
      document.getElementById('header-actions')!
    )
    : null;

  return (
    <div className="max-w-6xl mx-auto relative w-full">
      {headerActions}
      {!isLoading && profiles.length === 0 && <ProfilesEmptyState />}
      <ProfileList profiles={profiles} isLoading={isLoading && profiles.length === 0} />
      {profiles.length > 0 && (
        <LoadMoreButton hasMore={hasMore} isLoading={isLoading} onClick={loadMore} />
      )}
    </div>
  );
}
```

### Custom Hook (TanStack Query + Tauri)

```typescript
// /src/pages/profiles/(hooks)/useProfiles.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { invoke } from '@tauri-apps/api/core';
import type { Profile } from '@/types/audio-clone';

export function useProfiles() {
  const queryClient = useQueryClient();

  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => invoke<Profile[]>('list_profiles'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => invoke('delete_profile', { id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profiles'] }),
  });

  return {
    profiles,
    isLoading,
    handleDeleteProfile: deleteMutation.mutate,
  };
}
```

## Pattern 5: Parameterized Route

### File Structure

```
pages/
  profiles/
    @id/
      edit/
        +Page.tsx
        +config.ts
        __tests__/
          +Page.test.tsx
```

### Config (Dynamic — No Prerender)

```typescript
// /src/pages/profiles/@id/edit/+config.ts
export default {
  prerender: false,
};
```

### Page with Route Params

```tsx
// /src/pages/profiles/@id/edit/+Page.tsx
import { usePageContext } from 'vike-react/usePageContext';
import { useQuery } from '@tanstack/react-query';
import { invoke } from '@tauri-apps/api/core';

export default function EditProfilePage() {
  const { routeParams } = usePageContext();
  const profileId = routeParams.id;

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', profileId],
    queryFn: () => invoke('get_profile', { id: profileId }),
    enabled: !!profileId,
  });

  if (isLoading) return <LoadingSkeleton />;
  if (!profile) return <NotFound />;

  return <ProfileEditForm profile={profile} />;
}
```

## Pattern 6: Client-Only Pages (SPA Mode)

For pages that rely heavily on browser APIs and don't need SSR.

```typescript
// /src/pages/stories/+config.ts
import type { Config } from 'vike/types';

export default {
  ssr: false,
  title: 'Stories',
  description: 'Manage and curate your multi-clip audio sequences.'
} satisfies Config;
```

## Pattern 7: Head Tags & SEO

### Static Title and Description (via +config.ts)

```typescript
// /src/pages/settings/+config.ts
import type { Config } from 'vike/types';

export default {
  title: 'Settings',
  description: 'Configure your OmniVox application preferences.'
} satisfies Config;
```

### Dynamic Title

```typescript
// /src/pages/profiles/@id/+title.ts
import type { PageContext } from 'vike/types';

export function title(pageContext: PageContext) {
  return `${pageContext.data?.profile?.name ?? 'Profile'} - OmniVox`;
}
```

### Custom Head Component

```tsx
// /src/pages/+Head.tsx
export default function Head() {
  return (
    <>
      <link rel="icon" href="/favicon.ico" />
      <meta name="theme-color" content="#1a1a2e" />
    </>
  );
}
```

## Pattern 8: Route Guards

### Authentication Guard

```typescript
// /src/pages/admin/+guard.ts
import { redirect } from 'vike/abort';
import type { PageContext } from 'vike/types';

export function guard(pageContext: PageContext) {
  if (!pageContext.user) {
    throw redirect('/login');
  }
}
```

### Role-Based Guard

```typescript
// /src/pages/admin/settings/+guard.ts
import { redirect, render } from 'vike/abort';
import type { PageContext } from 'vike/types';

export function guard(pageContext: PageContext) {
  const { user } = pageContext;

  if (!user) throw redirect('/login');
  if (!user.isAdmin) throw render(403, 'Admin access required');
}
```

## Pattern 9: Error Page

```tsx
// /src/pages/_error/+Page.tsx
import { usePageContext } from 'vike-react/usePageContext';

export default function ErrorPage() {
  const { abortStatusCode, abortReason } = usePageContext();

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <h1 className="text-6xl font-bold text-error">{abortStatusCode ?? 500}</h1>
      <p className="text-lg text-base-content/60">
        {(abortReason as string) ?? 'Something went wrong'}
      </p>
      <a href="/" className="btn btn-primary">Go Home</a>
    </div>
  );
}
```

## Pattern 10: Client-Only Component

For components that use browser-only APIs (e.g., audio waveform, canvas).

```tsx
// Using clientOnly from vike-react
import { clientOnly } from 'vike-react/clientOnly';

const WaveformDisplay = clientOnly(
  () => import('@/components/WaveformDisplay')
);

export default function AudioPage() {
  return (
    <div>
      <h1>Audio Preview</h1>
      <WaveformDisplay fallback={<div className="skeleton h-32 w-full" />} />
    </div>
  );
}
```

## Pattern 11: Form with Zod Validation

Pages with forms use react-hook-form + zod, co-located in `(validations)/`.

### File Structure

```
pages/
  profiles/
    new/
      +Page.tsx
      +config.ts
      (validations)/
        profileSchema.ts
```

### Validation Schema

```typescript
// /src/pages/profiles/new/(validations)/profileSchema.ts
import { z } from 'zod';

export const profileSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional(),
  language: z.enum(['en', 'vi', 'ja', 'ko']),
});

export type ProfileFormData = z.infer<typeof profileSchema>;
```

### Form Page

```tsx
// /src/pages/profiles/new/+Page.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { navigate } from 'vike/client/router';
import { profileSchema, type ProfileFormData } from './(validations)/profileSchema';

export default function NewProfilePage() {
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
  });

  const onSubmit = async (data: ProfileFormData) => {
    await invoke('create_profile', { data });
    navigate('/profiles');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl mx-auto space-y-6">
      <fieldset>
        <label className="label">Name</label>
        <input {...register('name')} className="input input-bordered w-full" />
        {errors.name && <p className="text-error text-sm mt-1">{errors.name.message}</p>}
      </fieldset>
      <button type="submit" className="btn btn-primary">Create Profile</button>
    </form>
  );
}
```

## Pattern 12: Nested Layouts

```
pages/
  +Layout.tsx                # Global: sidebar + header + providers
  (marketing)/
    +Layout.tsx              # Marketing: different header, no sidebar
    about/+Page.tsx
    pricing/+Page.tsx
  (app)/
    +Layout.tsx              # App: with sidebar (inherits from global)
    +guard.ts                # Protect all app pages
    dashboard/+Page.tsx
    settings/+Page.tsx
```

```tsx
// /src/pages/(marketing)/+Layout.tsx
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main>{children}</main>
      <MarketingFooter />
    </div>
  );
}
```

## Quick Reference: File Types

| File | Purpose | Export Style |
|------|---------|-------------|
| `+Page.tsx` | Page component | `export default function` |
| `+Layout.tsx` | Layout wrapper | `export default function` with `children` |
| `+Loading.tsx` | Loading indicators | `export default { layout, component }` |
| `+config.ts` | Configuration | `export default { ... } satisfies Config` |
| `+guard.ts` | Route protection | `export function guard(pageContext)` |
| `+title.ts` | Dynamic title | `export function title(pageContext)` |
| `+Head.tsx` | Custom head tags | `export default function` |

## Tips

- **Use `satisfies Config`** on all `+config.ts` exports for type safety
- **Co-locate with parentheses** — `(components)/`, `(hooks)/`, `(validations)/` for page-scoped code
- **Shared components go to `@/components/`** — reusable across pages
- **Guards must throw** — `throw redirect()` or `throw render()`, never return
- **Prefer client-side fetching** — Use TanStack Query + Tauri invoke, not `+data.ts`
- **Use `navigate()`** — From `vike/client/router` for programmatic routing
- **Portal for header actions** — Use `createPortal` to mount actions into the global header
