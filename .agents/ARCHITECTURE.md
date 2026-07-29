# Agentic Kit Architecture

> Comprehensive AI Agent Capability Expansion Toolkit

---

## 📋 Overview

The Agentic Kit is a Unified, Scale-Adaptive system that includes:

- **9 Expert Agents** - Role-based AI personas operating in 3 modes: Solo, Squad, and Factory.
- **193 Skill Sets** - "Sci-Link" (Scientific Linkage) knowledge modules containing 600+ capabilities.
- **17 Workflows** - Slash command execution campaigns orchestrated by Metadata.
- **17 DNA Modules (Shared)** - Immutable foundational knowledge and standards.

---

## 🏗️ Directory Structure

```plaintext
.agents/
├── ARCHITECTURE.md          # Architecture Documentation (English)
├── CONCEPTS.md              # Rule, Skill, Workflow Definitions
├── agents/                  # 9 Specialist Agents
├── skills/                  # 193 Skills
├── workflows/               # 17 Slash Commands
├── rules/                   # Global Rules
└── .shared/                 # 17 Shared DNA Modules
```

---

## ⚡ Token & Complexity Optimization

To ensure agent operations remain fast, affordable, and maintainable during long runs, the system utilizes two specialized AI skill suites:

- **Context Optimization (Caveman Suite)**: Runs automatically to prevent context window exhaustion by compressing logs, tracking documents, commits, and review comments into ultra-terse language.
- **Opt-In Complexity Optimization (Ponytail Suite)**: Forces agents to build the simplest, most minimal, and "lazy" solutions (YAGNI, stdlib over dependencies, smallest diffs). Ponytail mode is **OFF** by default. To activate it, you MUST include one of these trigger phrases in your request:
  - `"apply ponytail"`, `"do not over engineer"`, `"Implement features by the fastest way"`, `"I want to implement this by the lazy way"`, `"fast solution for this"`, `"simplest solution"`, `"minimal solution"`, `"do less"`, `"shortest path"`, `"yagni"`

---

## 🤖 SDLC Agents (9 Roles)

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
| `ui-ux-designer` | **Design** | UI/UX Pro Max, layout prototyping |

---

## 🧩 Skill System (193 Total)

Modular knowledge domains that Agents can load on-demand based on context.

### OmniVox Core Skills
| Skill | Purpose |
|---|---|
| `audio-pipeline` | Audio processing pipeline for voice cloning & synthesis |
| `backend-rust` | Rust backend with Tauri 2.0, Poem, SQLite |
| `frontend-react` | React 19 + TypeScript + Vike frontend |

### Skill Categories
| Category | Count | Examples |
|---|---|---|
| 🎤 OmniVox Core | 3 | `audio-pipeline`, `backend-rust`, `frontend-react` |
| 🔒 Security & Pentesting | 42 | `vulnerability-scanner`, `red-team-tactics`, `penetration-tester-master` |
| ☁️ DevOps & Cloud | 35 | `docker-expert`, `kubernetes-architect`, `github-actions-templates` |
| 🧪 Testing & TDD | 22 | `tdd-workflow`, `testing-patterns`, `webapp-testing` |
| 📋 Planning & Strategy | 11 | `brainstorming`, `plan-writing`, `product-driven-planning` |
| 📝 Code Review & Quality | 10 | `code-review-checklist`, `code-reviewer`, `codex-review` |
| 🔀 Git & Collaboration | 10 | `git-collaboration-master`, `github-mcp`, `puppeteer-mcp` |
| 🏗️ Architecture & Design | 9 | `architecture`, `c4-component`, `software-architecture` |
| 🐛 Debugging | 9 | `debugger`, `systematic-debugging`, `debugging-toolkit-smart-debug` |
| 🐚 Shell & CLI | 7 | `bash-linux`, `bash-pro`, `powershell-windows` |
| 🗄️ Database | 5 | `database`, `data-engineering-data-pipeline` |
| 🎨 Frontend & UI | 4 | `daisyui`, `native-feel-cross-platform-desktop` |
| 📄 Other | 11 | `doc-coauthoring`, `research-engineer`, `auth-implementation-patterns` |

---

## 🔄 Workflows (17 Workflows)

Trigger workflows using `/command`.

| Command | Description |
|---|---|
| `/plan` | Development planning & roadmap |
| `/test` | Write & run automated tests (TDD) |
| `/security` | Vulnerability scan & system hardening |
| `/deploy` | Deploy to Server/Vercel |
| `/audit` | Comprehensive pre-delivery audit |
| `/status` | View project status report |
| `/api` | API Design & Documentation (OpenAPI 3.1) |
| `/document` | Auto-generate technical documentation |
| `/performance` | Performance & speed optimization |
| `/compliance` | Legal compliance check (GDPR, HIPAA) |
| `/monitor` | System monitoring & pipeline setup |
| `/onboard` | Onboard new team members |
| `/release-version` | Version update & Changelog |
| `/log-error` | Log errors to tracking system |
| `/update-docs` | Sync documentation with code |
| `/graphify` | Turn folder into navigable knowledge graph |
| `/squad` | Agile-Squad SDLC Pipeline Orchestration |

---

## 📊 System Metrics

| Metric | Value |
| ------ | ----- |
| **Total Agents** | 9 |
| **Total Skills** | 193 |
| **Standard Workflows** | 17 |
| **Shared DNA Modules** | 17 |
| **Domain Coverage** | ~98% Web/Mobile/DevOps/AI/Security |

---

**Agentic Kit** - A system designed to standardize AI intellectual power into a professional software production process. 🛰️🚀
