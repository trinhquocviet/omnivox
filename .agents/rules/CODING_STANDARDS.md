# Coding Standards & Conventions

> Rules, patterns, and guidelines for writing code in OmniVox.
> **Note**: For domain-specific rules, agents MUST refer to `frontend.md`, `backend.md`, and `testing-standard.md`.

---

## 1. General Principles
- **Explicit over implicit**: prefer clear, readable code over clever shortcuts.
- **Error handling is not optional**: every fallible operation must handle the error path.
- **No dead code**: remove or comment with `// TODO:` any unused code before merging.
- **Single responsibility**: functions and components do one thing well.
- **Consistency over personal preference**: follow the patterns already established in the codebase.

## 2. Rust Standards
*(See `backend.md` for overarching architecture)*
- **Toolchain**: Rust edition 2021, MSRV 1.85.0. Run `cargo fmt` and `cargo clippy -- -D warnings` before commits.
- **Error Handling**: Use `thiserror` for domain errors, `anyhow` for service layer. Never use `.unwrap()` in application code (use `?` propagation). Poem handler errors must serialize to `{ "error": "...", "code": "..." }`.
- **Async**: Use `tokio` for I/O. Use `tokio::task::spawn_blocking` for CPU-heavy tasks. Use cancellation tokens for long-running inferences.
- **Naming**: `PascalCase` (Types), `snake_case` (Functions, Modules, Tauri commands), `SCREAMING_SNAKE_CASE` (Constants).

## 3. TypeScript / React Standards
*(See `frontend.md` for detailed UI, styling, and path alias rules)*
- **Toolchain**: Strict TS mode, React 19 (functional components only), Prettier, ESLint.
- **Components**: Use typed props, named exports (no default exports).
- **Data Fetching**: Use **TanStack Query** for all server state. No direct `fetch` in components.
- **Forms**: Use **React Hook Form** with **Zod** validation.
- **State Management**: TanStack Query (Server Data) -> Zustand (Global UI State) -> React Hook Form (Forms) -> useState/useReducer (Local State).

## 4. CSS / Styling Standards
- Follow `frontend.md` (Section 4 & 5) for UI patterns, daisyUI + TailwindCSS rules, conditional classes (`clsx`), and ternary operator formatting.

## 5. File & Import Conventions
- Follow `frontend.md` (Section 6) for `@/` path aliases.
- **Import Grouping**: external → internal modules → types → styles.

## 6. Git & Commit Standards
- **Branch Naming**: `feature/*`, `fix/*`, `chore/*`, `docs/*`.
- **Commit Messages**: Use Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).
- **Pre-commit Checks**: Expected to pass `cargo fmt`, `cargo clippy`, `eslint --fix`, `prettier --write`.

## 7. Testing Standards
- Follow `testing-standard.md` for test strategies, mocking, coverage, and file placement (including the **Clutter Limit Rule** for `__tests__` folders).

## 8. Environment Variables
- Never commit `.env` files. Provide `.env.example`.
- `VITE_API_BASE` is used for Poem server base URL in dev.
