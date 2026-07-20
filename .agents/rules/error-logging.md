---
trigger: always_on
---

# ERROR-LOGGING.MD - Automatic Error Tracking & Learning

> **Goal**: Log all errors encountered during development to learn and improve. Prevent recurring errors.

---

## 🎯 1. WHEN TO LOG ERRORS

Agents MUST record errors in the `ERRORS.md` file in the following cases:

1. **Syntax Errors**:
   - Missing brackets, semicolons.
   - Incorrect import paths.
   - Typos in variable/function names.

2. **Logic Errors**:
   - Code runs but output is wrong.
   - If/else conditions do not cover all edge cases.
   - Infinite loops.

3. **Integration Errors**:
   - API call failures.
   - Database query errors.
   - Module not found.

4. **Runtime Errors**:
   - Null pointer exceptions.
   - Type mismatches.
   - Out of memory.

5. **Agent Errors (CRITICAL)**:
   - **Misinterpretation**: Agent misunderstands user intent or documentation.
   - **Execution Error**: Agent fails to implement the agreed Plan logic, deletes wrong code, or forgets imports.
   - **Hang/Loop**: Agent enters an infinite loop or hangs during a tool call.
   - **Hallucination**: Agent hallucinates non-existent codebase details or docs.

6. **Process & Test Failures**:
   - **Test Fail**: ANY time a test (Unit, E2E, Regression) fails.
   - **Build/Lint Fail**: Errors during code packaging or quality checks.
   - **Infrastructure Fail**: Environment errors, Docker errors, or disk full.

---

## 📝 2. LOGGING FORMAT

Every error MUST follow this structure in `ERRORS.md`:

```markdown
## [YYYY-MM-DD HH:MM] - Short Error Title

- **Type**: [Syntax/Logic/Integration/Runtime/Agent/Process]
- **Severity**: [Low/Medium/High/Critical]
- **File**: `path/to/file.extension:line_number`
- **Agent**: [Executing Agent Name]
- **Root Cause**: Root cause description (1-2 sentences)
- **Error Message**: 
  ```
  [Error code or stack trace]
  ```
- **Fix Applied**: Specific actions taken
- **Prevention**: How to avoid repeating this error in the future
- **Status**: [Fixed/Investigating/Deferred]

---
```

---

## 🔄 3. AUTOMATED PROCESS

1. **Detect**: When Agent encounters an error (test fail, build fail, runtime error).
2. **Classify**: Determine Type and Severity.
3. **Record**: Append to `ERRORS.md` using standard format.
4. **Notify**: Inform user that the error was logged with file path.
5. **Resolve**: Fix error and update Status.

---

## 📍 4. FILE LOCATIONS

- **Main File**: `ERRORS.md` (at project root)
- **Backup**: `.agents/logs/errors-[YYYY-MM].md` (monthly)

---

## ⚠️ 5. CRITICAL NOTES

1. **Never delete old errors**: Errors are learning assets.
2. **Always update Status**: Mark as Fixed when resolved.
3. **Privacy**: Do not log sensitive info (API Keys, Passwords).
4. **Periodic Review**: Review errors on weekends to extract lessons.

---

## 🎓 6. LEARNING FROM ERRORS

Any error repeating 2 or more times MUST be converted into:
- **New Rule**: For automated prevention.
- **Test Case**: For early detection.
- **Checklist Item**: In the pre-flight check.
