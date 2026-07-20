---
description: Log errors to the Error Log for learning and improvement
---

# /log-error - Automated Error Tracking System

This workflow guides the Agent on how to log errors systematically.

## 📋 Execution Steps

1. **Detect Error**:
   - Errors can stem from: Test fails, Build errors, Runtime exceptions, Logic bugs.
   - Read the full error message/stack trace.

2. **Classify Error**:
   - **Type**: Determine the type (Syntax/Logic/Integration/Runtime).
   - **Severity**: 
     - `Critical`: System fails to boot.
     - `High`: Core feature is broken.
     - `Medium`: Secondary feature has issues.
     - `Low`: Minor issue, minimal impact.

3. **Collect Information**:
   - File and line of code causing the error.
   - Which Agent is currently working.
   - Time of error.
   - Detailed error message.

4. **Write to ERRORS.md**:
   // turbo
   - Open `ERRORS.md`.
   - Append a new entry using the standard format (see `error-logging.md`).
   - Save the file.

5. **Notify User**:
   - "🐛 Logged the error in `ERRORS.md`. Proceeding to fix..."

6. **Resolve Error**:
   - Apply the fix.
   - Retest to ensure the error does not recur.
   - Update Status in `ERRORS.md` to `Fixed`.

7. **Learn from Error**:
   - If error repeats >= 2 times: Create a new Rule or Test case.
   - Update Pre-flight Checklist if necessary.

## 💡 Example

When encountering an import error:
```
Error: Cannot find module 'react-bootstrap/Alert'
```

The Agent will write to ERRORS.md:
```markdown
## [2026-02-02 11:25] - Missing Import for React Bootstrap Alert

- **Type**: Integration
- **Severity**: High
- **File**: `src/components/Dashboard.jsx:5`
- **Agent**: senior-software-engineer-frontend
- **Root Cause**: Imported package `react-bootstrap` but dependency is not installed.
- **Error Message**: 
  ```
  Cannot find module 'react-bootstrap/Alert'
  ```
- **Fix Applied**: Ran `npm install react-bootstrap` and checked imports.
- **Prevention**: Always check `package.json` before importing a new library.
- **Status**: Fixed
```

---

**Note**: This workflow runs automatically whenever an error occurs. The user does not need to call it manually.
