# CODE-QUALITY.MD - Engineering Excellence

> **Goal**: Ensure the source code is "Production-Grade" from the very first line.

---

## 🚫 1. Anti-Patterns (STRICTLY FORBIDDEN)

1.  **Console Logs**: Do not commit `console.log` or `print()` to the main branch (except in temporary debug files).
2.  **Magic Numbers**: Do not hardcode numbers in logic. Extract them to CONSTANTS.
3.  **Any Type**: Minimize the use of `any` in TypeScript. Define explicit types.
4.  **Long Functions**: Functions should not exceed 50 lines. Break down logic into smaller pieces.

---

## ✅ 2. Best Practices

1.  **Naming Conventions**:
    *   Variable/Function: `camelCase` (e.g., `userProfile`)
    *   Class/Component: `PascalCase` (e.g., `UserProfile`)
    *   Constant: `SCREAMING_SNAKE_CASE` (e.g., `MAX_RETRIES`)
    *   File: `kebab-case` (e.g., `user-profile.ts`)

2.  **Comments**:
    *   Explain "WHY", not "WHAT".
    *   Use JSDoc/DocString for public functions.

3.  **Error Handling**:
    *   Always use `try/catch` for async/await.
    *   Do not swallow errors (silent fail). Always log or throw.

---

## 🧪 3. Testing Requirements

1.  **Unit Tests**: Complex logic MUST have accompanying Unit Tests.
2.  **Coverage**: Strive for > 80% coverage in core modules.
