---
trigger: glob
glob: "**/*.{js,jsx,ts,tsx,css,scss,html,vue,svelte,dart,swift,kt,xml}"
---

# FRONTEND.MD - Client-Side Mastery

> **Goal**: Unified Web & Mobile UI management. A single source of truth for user experience.

---

## 🎨 1. PREMIUM UX/UI (Ref: .shared/ui-ux-pro-max/AESTHETICS.md)

1. **Aesthetics**: Fine-tuned HSL colors, standard Typography (Inter/Roboto). Adhere to Glassmorphism 2.0.
2. **Spacing**: 4px/8px grid system. Whitespace is luxury.
3. **Feedback**: Every interaction (Click, Tap) must have immediate visual feedback (Framer Motion).

---

## 📱 2. MOBILE & RESPONSIVE

1. **Touch Targets**: Minimum 44x44px button size (Thumb standard).
2. **Safe Areas**: Respect Notches and Home Indicators on iOS/Android.
3. **Mobile-First**: Code CSS for mobile first, override for PC later.

---

## ⚡ 3. PERFORMANCE DOMAIN

1. **Core Web Vitals**: LCP < 2.5s, CLS < 0.1, FID < 100ms.
2. **Optimistic UI**: Update UI BEFORE API returns (Zalo/Facebook style).
3. **Asset Optimization**: WebP images, lazy-load videos.

---

## 🛡️ 4. STATE & COMPONENT

1. **Atomic Design**: Small, highly reusable components (`<Button />`, `<INPUT />`).
2. **State**: Server State (TanStack Query) !== Client State (Zustand/Context). Keep them strictly separated.

---

## 💅 5. CODING STYLE & RENDERING

1. **Conditional Classes**: MUST use `clsx` library for dynamic CSS classes. Absolutely no complex template literals or manual string concatenation.
2. **Ternary Operator**: Limit ternary operators to short logic. Use one of two formats:
   - **Single-line**: `const classes = condition === "true" ? "active" : "inactive";`
   - **Three-line**:
     ```ts
     const classes = condition === "true"
       ? "active bg-white"
       : "bg-gray";
     ```
3. **JSX Extraction**: If HTML/JSX inside a condition is longer than **6 lines**, DO NOT write it inline. Must extract into a separate helper function (e.g., `renderActiveState()`) and call it in the main return.
4. **Styling Priority & Grouping**: Prioritize daisyUI component classes over TailwindCSS. Group utility classes by related module or function (e.g., flex properties together, width/height together). Example: `border flex grow shrink-1 bg-white` instead of `border flex bg-white grow shrink-1`.

---

## 📁 6. IMPORTS & FILE STRUCTURE

1. **Path Aliases**: ABSOLUTELY NO relative paths (`../`) for imports outside the current directory. Must use the `@/` alias (pointing to `src/` as defined in `vite.config.ts`).
   - ❌ Wrong: `import { Profile } from '../../types/voice-clone';`
   - ✅ Right: `import { Profile } from '@/types/voice-clone';`

2. **Private Feature Directories**: Any private feature-scoped directories (like components, hooks, utils, validations, workers) inside a specific module (e.g. `src/pages/...`) MUST be prefixed with an underscore to distinguish them from the global shared directories at `src/`.
   - ❌ Wrong: `src/pages/profiles/components/`
   - ✅ Right: `src/pages/profiles/_components/`
