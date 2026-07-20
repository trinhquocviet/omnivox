# Prompt Templates

This document contains reusable prompt templates for interacting with the Multi-Agent System in the OmniVox project. These templates ensure that you provide the correct context, role bindings, and operating modes to the agents to achieve predictable results.

---

## 1. Start a New Feature (Strict SDLC Pipeline)

Use this template to kick off the strict Software Development Life Cycle (SDLC) by invoking the Project Manager and defining the exact squad structure, constraints, and requirements.

**Copy and paste this into the chat:**

```text
@project-manager
I want you to act as a squad orchestrator with many sub agents to complete tasks. Please follow the role definitions in `.agents/agents/` and fulfill the requirements below. You should also check the skills in the project (`.agents/skills/`) to support your team.

You need to define a new directory with the task name inside the `tasks` directory and write all output documents there.

<requirements>
[Insert exact user requirements here. e.g., Add button to cleanup model downloaded...]
</requirements>

<rules>
- Generate documents only.
- Do not modify source code.
- Do not create implementation files.
- Do not generate patches or diffs.
- Do not propose exact code changes.
- Do not execute build commands.
- Stop after all planning documents are complete.
- Wait for explicit user approval before entering IMPLEMENTATION state.
</rules>
```

---

## 2. Fast Prototyping (Solo Ninja Mode)

Use this template when you need to quickly implement a minor feature or fix a bug without going through the entire SDLC. It sets the mode to "Solo-Ninja" so the agent can write code directly.

**Copy and paste this into the chat:**

```text
We are operating in Flexible (Solo-Ninja) Mode. I need to implement a quick change. Please prioritize speed and fast results over tedious checkpoints.

### Task
- **Goal:** [Insert goal, e.g., "Fix the alignment issue on the generated audio card."]
- **Target File:** [Optional file path, e.g., "src/components/AudioSynthesisCard/AudioSynthesisCard.tsx"]

Please investigate, propose a quick fix, and implement it immediately.
```

---

## 3. Code Review & Refactoring

Use this template to request a strict review of an existing component against the project's coding standards.

**Copy and paste this into the chat:**

```text
Please review and refactor the following component to ensure it complies with the project's clean-code standards and performance optimization guidelines.

### Target
- **File/Component:** [Insert path, e.g., "src/pages/profiles/new/+Page.tsx"]

### Review Criteria
- Check against `docs/coding/CODING_STANDARDS.md`
- Identify any unnecessary re-renders or performance bottlenecks.
- Ensure proper use of TanStack Query and Zustand.
- Do not change the core business logic, only improve the structure and performance.
```
