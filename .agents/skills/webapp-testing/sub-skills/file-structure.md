# File Structure

```
tests/
├── e2e/           # Full user flows
├── integration/   # API, data
├── component/     # UI units
└── fixtures/      # Shared data
```

**Note on Component Test Placement:**
- By default, unit/component tests can be placed alongside the code they test (e.g., `Component.test.tsx` next to `Component.tsx`).
- **Clutter Limit Rule**: If a specific directory or package grows to contain **more than 6 files**, you MUST create a `__tests__` directory inside it and move all test files into that folder to maintain a clean structure.