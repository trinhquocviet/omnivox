---
name: squad
description: Orchestrate the Agile-Squad to execute a feature via the strict SDLC pipeline.
---

# `/squad` - Agile-Squad SDLC Pipeline Orchestration

**When to use**: Use this when you want to kick off a new feature or complex task that requires passing through the full Software Development Life Cycle (SDLC) with distinct specialized agents (Business Analyst -> UI/UX -> QA/TE -> Frontend/Backend -> QC).

**Usage**: `/squad [feature description or task]`

## 📋 Execution Steps
1. **Identify the Project Manager**: The system assumes the role of the `project-manager` agent.
2. **Launch Phase 1 (Requirements)**: The Project Manager hands off the `[feature description or task]` to the `business-analyst` to create `00_RAW_REQUEST.md`, `01_BRD.md`, and `02_USER_STORIES.md`.
3. **Phase 2 (Design)**: Handoff to `ui-ux-designer`.
4. **Phase 3 (Architecture & Test Planning)**: Handoff to `quality-assurance` and `technical-engineer`.
5. **Phase 4 (Implementation)**: Handoff to `senior-software-engineer-frontend` and `senior-software-engineer-backend`.
6. **Phase 5 (Verification)**: Handoff to `quality-control` for final review.
7. **Tracking**: Throughout the process, maintain and update `00_PM_SQUAD_TRACKER.md`.

## ⚠️ Notes
- The strict sequence must not be skipped. 
- Ensure all artifacts from each phase are generated before moving to the next.
- **Working Directory**: If the user does not specify a directory to store the working documents for the feature/task, automatically create a new directory inside `tasks/` (e.g., `tasks/[feature-name]/`) to store all generated documents (`00_RAW_REQUEST.md`, `01_BRD.md`, tracker, etc.).
- **Autonomous Execution**: Unless the user gives specific restrictions or explicitly asks to pause for review, the squad should automatically document and implement the entire SDLC process (Phases 1 through 5) continuously as the default behavior.
- **Context Optimization (Caveman Suite)**: To prevent context exhaustion during long runs, the Project Manager MUST periodically use `/caveman-compress` on `00_PM_SQUAD_TRACKER.md` or other large planning documents. All squad members should proactively use their designated caveman skills (`caveman-commit`, `caveman-review`, `/caveman` mode) to drastically reduce output tokens while preserving technical accuracy.
- **Opt-In Complexity Optimization (Ponytail Suite)**: Ponytail mode is **OFF** by default. The squad will build robust standard implementations unless the user explicitly triggers Ponytail mode with phrases like `"apply ponytail"`, `"do not over engineer"`, `"Implement features by the fastest way"`, `"I want to implement this by the lazy way"`, `"fast solution for this"`, `"simplest solution"`, `"minimal solution"`, `"do less"`, `"shortest path"`, `"yagni"`, or complains about bloat/boilerplate. When triggered, the PM will enforce lazy development (YAGNI, stdlib first) and track tech debt.
