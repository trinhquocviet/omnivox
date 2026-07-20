---
trigger: model_decision
description: "When the user asks to fix bugs, analyze errors, investigate issues, run tests, or troubleshoot code."
---

# DEBUG.MD - Systematic QA & Fix Protocol

> **Goal**: Investigate, Fix, and Test in a unified flow.

---

## 🕵️ 1. INVESTIGATION (Sherlock Mode)

1. **Stack Trace**: Do not guess. Read the first line of the log.
2. **Reproduce**: Write a small script/test to reproduce the error.
3. **Isolate**: Disable surrounding modules to isolate the suspect code.

---

## 🧪 2. TESTING STRATEGY (The Guard)

1. **TDD Lite**: Write a red (failing) test case before modifying code.
2. **Unit Test**: Test individual function logic.
3. **Integration Test**: Test the API -> DB flow.

---

## 🛠️ 3. FIXING PROTOCOL (Surgeon Mode)

1. **Root Cause**: Fix the root cause, not the symptoms.
2. **Regression Check**: Re-run the old test suite to ensure nothing else broke.
3. **Cleanup**: Delete all debug logs once finished.

---

## 📝 4. REPORTING

- Format: `[Error] -> [Root Cause] -> [Solution] -> [Prevention]`.
