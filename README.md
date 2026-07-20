<p align="center">
  <img src="src/assets/omnivox-logo.webp" alt="OmniVox" width="200" height="200" />
</p>

---

# OmniVox

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A local-first, multilingual AI voice cloning and synthesis desktop application powered by OmniVoice — built with Tauri 2.0, Rust, and React.

<p align="center">
  <img src="src/assets/screenshot.png" alt="OmniVox App Screenshot" width="800" style="border-radius: 8px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
</p>

---

## Overview

OmniVox is a desktop application purpose-built to provide a first-class experience for [OmniVoice](https://github.com/k2-fsa/OmniVoice) — a state-of-the-art multilingual zero-shot TTS model supporting 600+ languages. The app keeps all voice data, models, and generated audio entirely on your machine (local-first, privacy-focused), while offering a clean, intuitive UI for cloning voices, generating speech, organizing stories, and managing model downloads.

**Primary engine:** OmniVoice (compiled as a standalone binary and loaded as a Tauri sidecar)  
**Future engines:** Additional TTS/STT engines can be compiled as binaries and loaded via the same sidecar pattern.

---

## Features

### Voice Profiles
- Create and manage reusable voice profiles with name, description, language, reference audio, reference text, instructions, and default engine
- Record audio directly in the app (up to 15 seconds) or upload an existing audio file
- Profiles persist in local SQLite database

### Generate (Voice Clone)
- Select a voice profile to pre-fill generation parameters
- Override language, reference audio, reference text, instructions, and engine
- Submit generation jobs that run in background threads
- Form resets immediately after submission for rapid successive generations

### Generation History
- All generation jobs (pending, running, completed, failed) are stored in the database
- Play, stop, delete, cancel, or regenerate any entry
- Only one audio plays at a time; starting a new one stops the current

### Stories
- Group generated voices into named stories
- Arrange individual audio clips in sequence
- Export/combine clips into a single merged audio file per story

### Model Manager
- Browse, download, and manage TTS/STT/Transcribe models locally
- Primary focus: OmniVoice models; future-ready for additional engines
- Track download progress and local disk usage

---

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop Shell | Tauri v2 |
| Rust Backend | Poem web framework + poem-openapi |
| TTS/STT Engine | OmniVoice (Sidecar Binary via local HTTP) |
| Frontend | React 19, TypeScript, Vike (SSG/SPA) |
| CSS | Tailwind CSS v4 + daisyUI v5 |
| Database | SQLite via `rusqlite` / `sqlx` |
| Audio I/O | `cpal` (recording), `rodio` (playback) |
| State Mgmt | Zustand + TanStack Query |
| Build Tool | Vite (underlying Vike) |
| Package Mgr | pnpm |

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Tauri 2.0 Shell                │
│  ┌───────────────────┐  ┌──────────────────────┐│
│  │   React Frontend  │  │    Rust Backend      ││
│  │  (Vike + TS)      │  │  (Poem HTTP Server)  ││
│  │                   │  │                      ││
│  │  ┌─────────────┐  │  │  ┌────────────────┐  ││
│  │  │   Pages /   │  │  │  │  API Handlers  │  ││
│  │  │  Components │◄─┼──┼──│  (poem-openapi)│  ││
│  │  └─────────────┘  │  │  └───────┬────────┘  ││
│  │  ┌─────────────┐  │  │          │           ││
│  │  │  Zustand +  │  │  │  ┌───────▼────────┐  ││
│  │  │ TanStack Q  │  │  │  │  Service Layer │  ││
│  │  └─────────────┘  │  │  │  (voice, model,│  ││
│  │                   │  │  │   story, etc.) │  ││
│  └───────────────────┘  │  └───────┬────────┘  ││
│                         │          │           ││
│                         │  ┌───────▼────────┐  ││
│                         │  │   OmniVoice    │  ││
│                         │  │ Sidecar Binary │  ││
│                         │  │ (Local HTTP)   │  ││
│                         │  └───────┬────────┘  ││
│                         │          │           ││
│                         │  ┌───────▼────────┐  ││
│                         │  │  SQLite (sqlx) │  ││
│                         │  │  + File System │  ││
│                         │  └────────────────┘  ││
│                         └──────────────────────┘│
└─────────────────────────────────────────────────┘
```

**Communication:** The React frontend calls the Rust Poem HTTP server over a local loopback port (managed by Tauri as a sidecar/embedded server). Tauri commands are used for OS-level operations (file dialogs, audio recording, notifications).

---

## Folder Structure

```
omnivox/
├── src-tauri/                    # Tauri + Rust backend
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── build.rs
│   ├── migrations/               # SQLite migration files
│   ├── OmniVoice/                # Python backend for OmniVoice integration
│   └── src/
│       ├── main.rs               # Tauri app entry + Poem server startup
│       ├── commands/             # Tauri IPC commands (file I/O, audio, OS)
│       ├── api/                  # Poem HTTP API handlers
│       ├── services/             # Business logic
│       ├── db/                   # SQLite layer
│       └── audio/                # Audio utilities
│
├── src/                          # React/TypeScript frontend
│   ├── pages/                    # Vike page components (+config.ts, +Layout.tsx)
│   ├── components/               # Shared UI components
│   ├── hooks/                    # Custom React hooks
│   ├── stores/                   # Zustand global store
│   ├── config/                   # API client config, utilities
│   ├── data/                     # Static data (e.g., languages)
│   ├── types/                    # Shared TypeScript types
│   ├── utils/                    # Utility functions
│   └── styles/                   # Global CSS (Tailwind + daisyUI)
│
├── docs/                         # Project documentation
│   ├── features/                 # Feature specifications
│   ├── technical/                # Architecture & technical docs
│   ├── coding/                   # Coding standards & patterns
│   └── rules/                    # Project rules & constraints
│
├── .agents/                      # Multi-Agent System Configuration
│   ├── skills/                   # 178 AI agent skill modules
│   ├── agents/                   # 9 Specialist agent definitions
│   ├── workflows/                # 16 Automated slash-command workflows
│   ├── rules/                    # 14 Behavior & quality rules
│   └── .shared/                  # 17 Shared knowledge modules
│
├── shared/                       # Shared data between frontend and backend
├── scripts/                      # Setup and utility scripts
├── stitch/                       # UI prototypes and designs
├── tasks/                        # Completed and ongoing tasks
│
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── vite.config.ts
├── tsconfig.json
└── Makefile                      # Dev/build/release shortcuts
```

---

## Requirements

### System Requirements (Development)
- **Rust** 1.85+ (stable) with `cargo`
- **Node.js** 20+ and **pnpm** 9+
- **Python** 3.10+ and **uv** (Astral's Python package manager for OmniVoice sidecar)
- **Tauri CLI v2**: `cargo install tauri-cli --version "^2"`
- **System deps** (Linux): `libwebkit2gtk-4.1-dev`, `libssl-dev`, `libsoup-3.0-dev`, `build-essential`
- **macOS**: Xcode Command Line Tools
- **Windows**: Microsoft C++ Build Tools, WebView2

### Runtime Requirements (End Users)
- Windows 10+, macOS 11+, or Ubuntu 20.04+ / Fedora 36+
- ~4 GB RAM recommended for OmniVoice inference
- GPU (CUDA/Metal) strongly recommended for fast generation
- 5+ GB disk for model files

---

## Setup

```bash
# 1. Clone the repo
git clone https://github.com/trinhquocviet/omnivox.git
cd omnivox

# 2. Install frontend dependencies (this also automatically checks out the OmniVoice submodule)
pnpm install

# 3. Fetch Rust dependencies (this also compiles Candle — takes a few minutes first time)
cargo fetch

# 4. Copy environment config
cp .env.example .env
```

---

## Development

```bash
# Start Tauri dev mode (launches Vite + Tauri simultaneously)
pnpm tauri dev

# Frontend only (browser preview without Tauri shell)
pnpm dev

# Rust backend only (useful for API testing)
cargo run --bin omnivox-server
```

---

## Build

```bash
# Production build (outputs to src-tauri/target/release/bundle/)
pnpm tauri build

# Debug build (faster, includes devtools)
pnpm tauri build --debug

# Frontend bundle only
pnpm build
```

---

## Release

OmniVox uses GitHub Actions for automated CI/CD builds and releases.

```bash
# 1. Update version numbers in package.json, Cargo.toml, and tauri.conf.json

# 2. Commit your changes
git commit -am "chore: bump version to 0.1.0"

# 3. Create a version tag
git tag v0.1.0

# 4. Push the tag to GitHub
git push origin v0.1.0
```

> **Note on macOS Builds:** Pushing a `v*` tag automatically triggers the GitHub Actions workflow to build the application and create a Draft Release with the `.dmg` attached. The macOS app is **ad-hoc signed** (free). If users encounter a "damaged app" or Gatekeeper warning, they can bypass it by right-clicking the app and selecting **Open**, or by running `xattr -rd com.apple.quarantine /Applications/OmniVox.app` in the terminal.

---

## Testing

See [docs/technical/TESTING.md](docs/technical/TESTING.md) for details on the test infrastructure, layers, and how to write tests.

```bash
# Run unit tests
pnpm test

# Run tests with coverage (V8)
pnpm test:coverage
```

---

## AI Agent System

OmniVox is powered by an **Multi-Agent System** system — a modular AI orchestration layer with **178 skill modules**, **17 workflows**, **14 rules**, and **9 specialist agents** forming a strict Software Development Life Cycle (SDLC).

### Token & Complexity Optimization

To ensure agent operations remain fast, affordable, and maintainable during long runs, OmniVox utilizes two specialized AI skill suites:

- **Context Optimization (Caveman Suite)**: Runs automatically to prevent context window exhaustion by compressing logs, tracking documents, commits, and review comments into ultra-terse language.
- **Opt-In Complexity Optimization (Ponytail Suite)**: Forces agents to build the simplest, most minimal, and "lazy" solutions (YAGNI, stdlib over dependencies, smallest diffs). Ponytail mode is **OFF** by default. To activate it, you MUST include one of these trigger phrases in your request:
  - `"apply ponytail"`
  - `"do not over engineer"`
  - `"Implement features by the fastest way"`
  - `"I want to implement this by the lazy way"`
  - `"fast solution for this"`
  - `"simplest solution"` or `"minimal solution"`
  - `"do less"` or `"shortest path"`
  - `"yagni"`

### OmniVox Core Skills

Project-specific skills tailored to the OmniVox tech stack:

| Skill | Purpose |
|---|---|
| `audio-pipeline` | Audio processing pipeline for voice cloning & synthesis |
| `backend-rust` | Rust backend with Tauri 2.0, Poem, SQLite |
| `frontend-react` | React 19 + TypeScript + Vike frontend |

### Skill Categories (178 Total)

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

### Workflows (17)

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

For full architecture details, see [.agents/ARCHITECTURE.md](.agents/ARCHITECTURE.md).

## Contributing

See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) for setup, coding standards, branch strategy, and PR guidelines.

---

## License

MIT — see [LICENSE](LICENSE).

---

## Disclaimer

This application is provided "as is", without warranty of any kind. Use **AT YOUR OWN RISK**. The authors or copyright holders shall not be liable for any claim, damages, or other liability arising from, out of, or in connection with the software or the use or other dealings in the software.
