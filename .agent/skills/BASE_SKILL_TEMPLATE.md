# OmniVox — Agent Skills Index

> This document is the entry point for AI agents working on the OmniVox codebase. Read this first, then consult the referenced skill documents for the area you are working in.

---

## What is OmniVox?

OmniVox is a **Tauri 2.0 desktop application** for multilingual AI voice cloning and synthesis, powered by the OmniVoice TTS engine. It has:
- A **Rust backend** (Poem HTTP server + any-tts inference + SQLite)
- A **React/TypeScript frontend** (Vike + daisyUI + Tailwind)
- A **Tauri shell** for native OS integration

---

## Quick Reference: Where to Find Things

| I need to... | Look at |
|---|---|
| Add/modify an API endpoint | `src-tauri/src/api/` + `docs/technical/API_SPEC.md` |
| Change database schema | `src-tauri/src/db/migrations/` + `docs/technical/DATABASE.md` |
| Add a new UI page | `src/pages/` (Vike file-based routing) |
| Modify TTS generation logic | `src-tauri/src/services/voice_service.rs` |
| Change audio recording/playback | `src-tauri/src/audio/` + `src-tauri/src/commands/audio.rs` |
| Add a React component | `src/components/` |
| Understand feature requirements | `docs/features/FEATURES.md` |
| Check coding rules | `docs/coding/CODING_STANDARDS.md` + `docs/rules/PROJECT_RULES.md` |
| Understand the full architecture | `docs/technical/ARCHITECTURE.md` |

---

## Skill Documents

- [`agent-skills/backend-rust.md`](./backend-rust.md) — Rust patterns, Poem API, service layer, error handling
- [`agent-skills/frontend-react.md`](./frontend-react.md) — React patterns, Vike routing, TanStack Query, Zustand
- [`agent-skills/frontend-daisyui/SKILL.md`](./frontend-daisyui/SKILL.md) — Official daisyUI 5 reference, components, classes and install notes
- [`agent-skills/native-feel-cross-platform-desktop/SKILL.md`](./native-feel-cross-platform-desktop/SKILL.md) — Native-feel cross-platform desktop guidelines (architecture, webview, IPC)
- [`agent-skills/database.md`](./database.md) — SQLite/sqlx patterns, migrations, repositories
- [`agent-skills/audio-pipeline.md`](./audio-pipeline.md) — Recording, playback, story merge pipeline
- [`agent-skills/tauri-integration.md`](./tauri-integration.md) — Tauri commands, IPC, permissions, app lifecycle

---

## Critical Rules (must know before any change)

1. **Tauri 2.x only** — do not use Tauri v1 APIs or patterns
2. **No unwrap() in production code** — use `?` and proper error types
3. **One audio plays at a time** — always go through `useAudioStore` / `AppAudioPlayer`
4. **TanStack Query for all API calls** — no direct `fetch()` in components
5. **Poem server binds to 127.0.0.1 only** — never 0.0.0.0
6. **Profile snapshot is mandatory** — every generation must store a JSON copy of the profile params
7. **Deleting a profile does NOT delete generation history** — `ON DELETE SET NULL` FK
8. **15-second hard limit for audio recording** — enforced in Rust, not just UI
9. **No Python in the main app** — Python only in `scripts/` as optional utilities
10. **pnpm only** — no npm/yarn/bun

---

## Development Workflow

```bash
# Start development (Tauri + Vite hot reload)
pnpm tauri dev

# Type check frontend
pnpm typecheck

# Lint frontend
pnpm lint

# Test frontend
pnpm test

# Rust checks
cargo clippy -- -D warnings
cargo test
cargo fmt --check
```

---

## Common Tasks Checklist

### Adding a new API endpoint:
1. Add route handler in `src-tauri/src/api/{module}.rs`
2. Register route in `src-tauri/src/api/mod.rs`
3. Add business logic in `src-tauri/src/services/{module}_service.rs`
4. Add DB query in `src-tauri/src/db/repos/{module}_repo.rs`
5. Add TypeScript API function in `src/lib/api.ts`
6. Update `docs/technical/API_SPEC.md`

### Adding a new page:
1. Create `src/pages/{name}/+Page.tsx`
2. Create `src/pages/{name}/+config.ts` (if custom config needed)
3. Add navigation link in sidebar component
4. Add TanStack Query hooks as needed

### Adding a new database column:
1. Create `src-tauri/src/db/migrations/NNN_description.sql`
2. Update struct in `src-tauri/src/db/models.rs`
3. Update repo queries in `src-tauri/src/db/repos/`
4. Update `docs/technical/DATABASE.md`
