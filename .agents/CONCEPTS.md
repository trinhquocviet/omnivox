# 🌌 Multi-Agent System Concepts

This document defines the three core components that establish the power and discipline of Agents in the Multi-Agent system.

---

## 📜 1. Rule / Persona
- **Definition:** Defines **who** the Agent is, their mindset, and behavioral constraints. It acts as the "Constitution" and "Moral Compass".
- **Examples:** Always use Optional Chaining; never delete legacy code unless explicitly requested.

## 🧠 2. Skill / Knowledge
- **Definition:** Modular knowledge and expertise units that an Agent can "equip". It defines **what** the Agent knows and can do in a specific domain.
- **Examples:** `modern-web-architect` (Web Expert), `security-auditor` (Security Expert).

## ⚡ 3. Workflow / Playbook
- **Definition:** Pre-defined, step-by-step execution scripts for complex or high-risk tasks. It defines **how** an Agent performs a specific action.
- **Examples:** The `/debug` flow MUST find the root cause and write tests before fixing the code.

---

### 💡 Analogy: Building a House

| Concept | Real-World Analogy | System Role |
| :--- | :--- | :--- |
| **Rule** | **Professional Ethics** (Careful, Honest) | Behavioral control & safety limits |
| **Skill** | **Degree & Trade Skills** (Masonry, Painting) | Provides specialized domain knowledge |
| **Workflow** | **Blueprints & Construction Steps** (Foundation -> Roof) | Ensures precise execution process |

---

## 🔄 4-Step Management Cycle (PDCA)

The system operates on a closed-loop quality management cycle to ensure perfect outcomes.

| Step | Name | Agent Role | Purpose |
| :--- | :--- | :--- | :--- |
| **1. PLAN** | **Planning** | `project-manager` | Define MVP, PRD, and create an execution plan. |
| **2. DO** | **Execution** | **Worker Agents** | Build the feature exactly as planned. |
| **3. CHECK** | **Inspection** | `quality-control` / `quality-assurance` | Independent inspection, run tests, and verify acceptance criteria. |
| **4. ACT** | **Adjustment** | `project-manager` | Optimize based on test results or approve for release. |

---
*This document ensures all Agents fully understand the "rules of the game" for the project.*
