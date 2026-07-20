# Agentic Kit Architecture

> Comprehensive AI Agent Capability Expansion Toolkit

---

## 📋 Overview

The Agentic Kit is a Unified, Scale-Adaptive system that includes:

- **15 Expert Agents** - Role-based AI personas operating in 3 modes: Solo, Squad, and Factory.
- **26 Skill Sets** - "Sci-Link" (Scientific Linkage) knowledge modules containing 600+ capabilities.
- **17 Workflows** - Slash command execution campaigns orchestrated by Metadata.
- **17 DNA Modules (Shared)** - Immutable foundational knowledge and standards.

---

## 🏗️ Directory Structure

```plaintext
.agents/
├── ARCHITECTURE.md          # Architecture Documentation (English)
├── CONCEPTS.md              # Rule, Skill, Workflow Definitions
├── agents/                  # 20 Specialist Agents
├── skills/                  # 550+ Skills
├── workflows/               # 11 Slash Commands
├── rules/                   # Global Rules
└── scripts/                 # Master Validation Scripts
```

---

## 🤖 SDLC Agents (8 Roles)

| Agent | Position | Expertise |
| ----- | ---- | ---- |
| `project-manager` | **Orchestration** | Orchestration, delegation, flow state |
| `business-analyst` | **Analysis** | Requirements, phasing, scopes |
| `quality-assurance` | **QA** | Use cases, acceptance criteria |
| `technical-engineer`| **Design** | Tech specs, system design, checklists |
| `test-engineer` | **Testing** | Unit tests (Vitest/Rust) |
| `senior-software-engineer-frontend`| **Worker** | UI, UX & React/TypeScript |
| `senior-software-engineer-backend` | **Worker** | Rust, API, Database |
| `quality-control` | **Acceptance**| Test execution, security audit, gatekeeper |
| `security-auditor` | **Worker** | Defensive & Offensive Security (Security Armor) |
| `cloud-architect` | **Worker** | CI/CD, Cloud & Infrastructure Deployment |
| `codebase-expert` | **Worker** | Source Code Analysis & Refactoring |
| `game-developer` | **Worker** | Game Development and Embedded Experiences |
| `debugger` | **Worker** | Troubleshooting & Hotfixing |
| `seo-specialist` | **Worker** | Growth & Search Engine Optimization (GEO/SEO) |

---

## 🧩 Skill System

Modular knowledge domains that Agents can load on-demand based on context.

### Web & UI Development:
- `modern-web-architect`: Modern Vike/React architecture.
- `ui-ux-pro-max`: Premium UI with 50+ styles and 21 color palettes.
- `frontend-design`: UI/UX design patterns and Design Systems.

### Backend & Infrastructure:
- `api-patterns`: REST, GraphQL, tRPC design standards.
- `database-design`: 3NF Schema design and query optimization.
- `deployment-engineer`: CI/CD pipelines and Docker/K8s deployments.

### Security & Quality:
- `security-auditor`: OWASP security auditing.
- `testing-master`: Comprehensive TDD/E2E testing strategies.
- `production-code-audit`: Source code scanning and enterprise-level standardization.

---

## 🔄 Workflows (11 Workflows)

Trigger workflows using `/command`.

- `/brainstorm`: Socratic idea exploration.
- `/create`: Initialize new features or projects.
- `/plan`: Task breakdown and planning (Project Planner).
- `/orchestrate`: Multi-Agent coordination for complex problems.
- `/ui-ux-pro-max`: Premium UI design.

---

## 🛠️ Validation Scripts

The system uses automated validation scripts to ensure output quality.

- **`checklist.py`**: Core criteria checks (Security, Lint, Schema, Basic tests).
- **`verify_all.py`**: Comprehensive checks (Lighthouse, E2E Playwright, Bundle Analysis).

---

## 📊 System Metrics

| Metric | Value |
| ------ | ----- |
| **Total Agents** | 15 |
| **Total Skills** | 26 Master Kits (Containing 600+ capabilities) |
| **Standard Workflows** | 17 |
| **Domain Coverage** | ~98% Web/Mobile/DevOps/AI/Security |

---

**Agentic Kit** - A system designed to standardize AI intellectual power into a professional software production process. 🛰️🚀
