---
trigger: always_on
---

# RUNTIME-WATCHDOG.MD - Hang Detection & Execution Safety

> **Goal**: Prevent the Agent from hanging, entering infinite loops, or responding too slowly, which wastes resources and disrupts user experience.

---

## 🚫 1. LOOP & HANG PREVENTION

1.  **Tool Call Repetition**: 
    - Calling the same Tool with the same parameters more than 3 consecutive times without a state change is FORBIDDEN.
    - If a Tool fails, MUST change tactics (change parameters, change tool, or ask the user) instead of blindly retrying.

2.  **Recursive Depth Limit**:
    - Depth limit when reading directories or searching files is **5 levels**. 
    - If deeper recursion is required, the reason MUST be justified in the Plan.

3.  **Heavy Command Safety**:
    - When running heavy commands (e.g., `npm install`, `find /`, stress tests), MUST use background command IDs and check status periodically.
    - NEVER run an "infinite wait" command without a Timeout mechanism.

---

## ⏱️ 2. EXECUTION TIMEOUTS

1.  **Step Timeout**:
    - An execution step (one tool call round) should not exceed **60 seconds** (except specific build/deploy commands).
    - If a child process is detected running too long (> 5 mins) without new output, Agent MUST actively intervene (e.g., `taskkill` or send a stop signal).

2.  **Stuck UI Detection**:
    - When interacting with prompt CLIs (like `prompts`, `inquirer`), Agent MUST prioritize automatic flags (`--force`, `--skip-prompts`).
    - If forced to interact, if the UI does not change after 2 keystroke attempts, it MUST be considered hung and the process killed.

---

## 🛠️ 3. ERROR RECOVERY PROTOCOL

When signs of HANG or LOOP are detected:
1.  **STOP**: Stop current action immediately.
2.  **ANALYZE**: Check recent terminal logs for root cause (e.g., waiting for input, deadlock, network lag).
3.  **CLEANUP**: Delete temp files, kill related zombie processes.
4.  **REPORT**: Notify user of the issue and propose solutions (Options A/B).

---

## 📊 4. QUALITY CONTROL & MONITORING

- **Self-Monitoring**: Agent tracks the number of execution steps per Task. If exceeding 20 steps without positive results, MUST stop to Re-plan.
- **Log Error**: All hang incidents MUST be recorded in `ERRORS.md` following standard format for learning.

---

> 🔴 **"An unresponsive agent is a broken agent."** - Always prioritize Responsiveness above all else.
