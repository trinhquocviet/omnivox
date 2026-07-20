---
name: product-driven-planning
description: Implement the 4-step product-driven planning workflow (Requirements -> Use Cases -> Architecture -> QC Test Plans) for comprehensive feature planning.
---

# Product-Driven Planning Workflow

## Overview
This skill implements the rigorous, phase-gated 4-step planning workflow. It ensures that every technical decision traces directly back to a user need, anticipating edge cases before writing code.

**Announce at start:** "I'm using the product-driven-planning skill to map out this feature from user requirements down to QA test plans."

Use this skill when planning a significant new feature, epic, or subsystem where user roles, UI layout, and architectural decisions need to be thoroughly analyzed.

## 4-Step Planning Process

When executing this skill, you must generate (or sequentially update) documentation that covers the following four layers. Each layer must be approved by the user before moving to the next.

### Step 1: User Requirements (The "What" and "Who")
Draft a `USER_REQUIREMENTS.md` covering:
- **User Personas:** Who is this for? Define Primary, Secondary, and Tertiary users.
- **Functional Requirements (FR):** What the system must do. Use MoSCoW prioritization (`Must`, `Should`, `Could`, `Won't`).
- **Non-Functional Requirements (NFR):** Constraints like performance, theming, UI standards.
- **User Stories (Epics):** High-level goals from the user's perspective.
- **Out of Scope:** Explicitly state what is NOT being built to prevent feature creep.

### Step 2: Use Cases (The "How" - User Interaction)
Draft a `USE_CASES.md` based on the Requirements:
- **Main Flow (Happy Path):** Step-by-step user interaction.
- **Alternative / Error Flows:** What happens when things go wrong or edge cases occur?
- **Preconditions and Postconditions:** State of the app before and after.
- **Requirement Mapping:** Link each use case back to the specific FRs it fulfills.

### Step 3: Technical Architecture (The "How" - Engineering)
Draft a `TECHNICAL_ARCHITECTURE.md` based on the Use Cases:
- **Tech Stack & Libraries:** Specific tools needed.
- **File & Component Structure:** Where will the logic live?
- **State Management & Data Flow:** How is data updated and synchronized?
- **Implementation Phasing:** Break down the work into logical phases (e.g., MVP Core, Editing, Export).

### Step 4: Quality Control & Test Plan (The "Verification")
Draft a `QC_TEST_PLAN.md` based on the Architecture:
- **Test Strategy:** Unit, Component, E2E mapping.
- **Code Samples:** Draft exact pseudo-code or minimal test files for core logic.
- **Manual Checklist:** Provide a step-by-step checklist for manual UI verification.
- **Edge Cases Table:** A table of known edge cases and expected behaviors.

## Best Practices
- **ASCII Diagrams:** Use text-based visual layouts for UI wireframes and architectural flows to convey information clearly.
- **Traceability:** Ensure every test traces back to an architectural component, which traces back to a use case, which fulfills a user requirement.
- **Persona-Driven Perspective:** Always evaluate decisions through the lens of the defined user personas.
