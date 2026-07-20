---
trigger: glob
glob: "**/*.{test,spec}.{js,ts,jsx,tsx,py,rs,go,java}"
---

# TESTING-STANDARD.MD - Quality Assurance Protocol

> **Goal**: "Code without Tests is Dead Code". Ensure all features work as designed before reaching Production.

---

## 📐 1. The Testing Pyramid

Adhere to the golden ratio of testing:

1.  **Unit Tests (70%)**:
    *   Test the smallest functions/methods.
    *   Requirement: Extremely fast (< 1ms/test), no real IO/Network (must Mock).
2.  **Integration Tests (20%)**:
    *   Test combinations of modules (API + DB, Component + Store).
    *   Requirement: Use Docker Testing DB or In-memory DB.
3.  **E2E Tests (10%)**:
    *   Test real user journeys.
    *   Tools: Playwright, Cypress.

---

## 📝 2. Naming Conventions & Organization

*   **File Name**: `*.test.ts` or `*.spec.ts`.
*   **File Placement**:
    *   By default, save test files in the same directory as the source code (e.g., `feature.ts` and `feature.test.ts`).
    *   **Clutter Limit Rule**: If a directory/package has **more than 6 files**, MUST create a `__tests__` subdirectory and move all test files there to maintain a clean project structure.
*   **Structure**:
    ```typescript
    describe('AuthService', () => {           // Module Name
      describe('login()', () => {             // Function Name
        it('should return token when creds are valid', () => { // Expected behavior
          // ...
        });
        
        it('should throw 401 when password wrong', () => {     // Edge case
          // ...
        });
      });
    });
    ```

---

## 🛠️ 3. Mocking Strategy

*   **External Services**: MUST mock 3rd-party APIs (Stripe, SendGrid, Google Auth). Never call real APIs in tests.
*   **Database**:
    *   Unit Test: Repository Pattern -> Mock Repository.
    *   Integration Test: Use Test Database (SQLite/Docker).

---

## 📊 4. Coverage Requirements

*   **Core Logic**: > 80% Statement Coverage.
*   **Utils/Helpers**: > 90% Coverage.
*   **UI Components**: Test behavior, do not test implementation details.

> **Golden Rule:** "Red - Green - Refactor". Write failing tests first, write code to pass, then optimize.
