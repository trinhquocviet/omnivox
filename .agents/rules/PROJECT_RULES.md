# Project Rules

> Hard rules that govern what can and cannot be done in OmniVox. These are not suggestions — they are constraints enforced by code review and CI.

---

## R-01 — Technology Constraints

### MUST USE
- **Tauri 2.x** (latest stable) — no Tauri 1.x patterns
- **Rust** for all backend logic, TTS inference, database, and audio I/O
- **TypeScript** (strict) for all frontend code — no plain JavaScript
- **React 19** functional components — no class components
- **Vike** for page routing — no Next.js, no React Router
- **daisyUI v5** + **Tailwind CSS v4** for styling
- **SQLite** via `sqlx` — no other databases
- **Poem** + `poem-openapi` for the HTTP API layer
- **OmniVoice** sidecar binary for TTS inference (communicating via local HTTP API)
- **pnpm** for package management — no npm, no yarn, no bun

### LIMITED USE (allowed but constrained)
- **Python**: only as a subprocess helper for model download/conversion utilities. No Python web servers. No Python in the Tauri process. Python scripts live in `scripts/` and are never imported by the main application.
- **JavaScript**: only in Vite/tooling config files (e.g., `vite.config.ts`) — all application code must be TypeScript

### MUST NOT USE
- Electron — we use Tauri
- Next.js — we use Vike
- Any cloud TTS API — local-only inference
- Any telemetry or analytics SDK
- `localStorage` or `sessionStorage` in the frontend — use Zustand (in-memory) or the Rust API for persistence
- Direct `fetch()` in React components — use TanStack Query
- `unwrap()` / `expect()` in production Rust code outside of initialization

---

## R-02 — Audio Rules

- **Maximum recording length: 15 seconds** (hard-coded in Rust recorder, enforced by auto-stop timer)
- **One audio at a time**: the `AudioPlayer` singleton must stop current playback before starting new audio
- **Reference audio format**: WAV 16-bit 44.1kHz stored in `{app_data_dir}/profiles/`
- **Generated audio format**: WAV by default, MP3 optional (configurable in settings)
- **Audio files are never stored in the project source tree** — all audio lives under `{app_data_dir}`

---

## R-03 — Data Rules

- **Never delete generation history implicitly**: deleting a Voice Profile does NOT cascade-delete its generation history. The `profile_id` FK uses `ON DELETE SET NULL`.
- **Profile snapshots are required**: every generation must store a JSON snapshot of the voice profile parameters used, regardless of whether the profile still exists
- **Soft cancel only**: cancelling a running generation updates its status to `cancelled`; the audio file (if partially written) is deleted
- **Story clips reference generation history, not audio files directly**: clips must only reference `generation_history` entries with `status = 'completed'`

---

## R-04 — API Rules

- All endpoints return JSON (no plain text responses except SSE streams)
- All errors use the envelope: `{ "error": "Human message", "code": "MACHINE_CODE" }`
- HTTP status codes must be semantically correct:
  - `200` — success with body
  - `201` — created
  - `202` — accepted (async job started)
  - `204` — success, no body
  - `400` — validation error (client fault)
  - `404` — resource not found
  - `409` — conflict (e.g., cannot delete running generation)
  - `422` — semantic validation error (valid JSON but invalid business logic)
  - `500` — unexpected server error
- Pagination is required for list endpoints that can return more than 100 items

---

## R-05 — Security Rules

- The Poem HTTP server **must** bind to `127.0.0.1` only — never `0.0.0.0`
- File paths received from the frontend must be validated to be within `{app_data_dir}` before any file I/O
- Tauri `allowlist` / `permissions` must be minimal — only grant what each command needs
- No API keys, tokens, or secrets in source code or `.env` files committed to version control
- Model downloads fetch from trusted sources (HuggingFace) over HTTPS only

---

## R-06 — Performance Rules

- Model weights are loaded once and cached — no re-loading per generation request
- The generation queue has a configurable bounded concurrency (default: 2) — never unbounded
- SQLite WAL mode must be enabled at connection time
- Frontend bundle must not include model weight files
- Images and static assets must be optimized before commit (run `pnpm optimize-assets`)

---

## R-07 — Code Quality Rules

- `cargo clippy -- -D warnings` must pass (zero warnings)
- `cargo fmt --check` must pass
- ESLint and Prettier must pass for all `.ts`/`.tsx` files
- TypeScript `strict: true` must be maintained — no `// @ts-ignore` except with an explanatory comment
- No `console.log()` in committed frontend code — use a structured logger or remove
- No `println!()` in committed Rust code — use `tracing::debug!()` / `tracing::info!()`

---

## R-08 — Versioning Rules

- Version number is the single source of truth in `src-tauri/tauri.conf.json`
- `package.json` and `Cargo.toml` versions must match `tauri.conf.json` — enforced by `make version`
- Release tags are `v{MAJOR}.{MINOR}.{PATCH}` (e.g., `v1.2.0`)
- Breaking API changes require a minor or major version bump

---

## R-09 — Accessibility Rules

- All interactive elements must be keyboard-accessible
- Icon-only buttons must have an `aria-label`
- Color is not the only means of conveying state (use text labels alongside status badges)
- daisyUI's built-in accessibility features must not be overridden

---

## R-10 — Localization Rules

- UI string literals must NOT be hardcoded in components — use the i18n system (`react-i18next`)
- Translation files live in `src/locales/{lang}.json`
- English (`en`) is the required baseline language
- Vietnamese (`vi`) is a first-class language (maintained by the project)
- OmniVoice's language list (for voice generation) is separate from the app UI language
