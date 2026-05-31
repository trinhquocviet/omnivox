<p align="center">
  <img src="src/assets/omnivox-logo.webp" alt="OmniVox" width="200" height="200" />
</p>

---

# OmniVox

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A local-first, multilingual AI voice cloning and synthesis desktop application powered by OmniVoice — built with Tauri 2.0, Rust, and React.

---

## Overview

OmniVox is a desktop application inspired by [jamiepine/voicebox](https://github.com/jamiepine/voicebox), purpose-built to provide a first-class experience for [OmniVoice](https://github.com/k2-fsa/OmniVoice) — a state-of-the-art multilingual zero-shot TTS model supporting 600+ languages. The app keeps all voice data, models, and generated audio entirely on your machine (local-first, privacy-focused), while offering a clean, intuitive UI for cloning voices, generating speech, organizing stories, and managing model downloads.

**Primary engine:** OmniVoice (via [omnivoice-rs](https://github.com/k2-fsa/OmniVoice/tree/master/omnivoice-rs))  
> **Note:** We must use `omnivoice-rs` over `any-tts` for OmniVoice models because `any-tts` does not currently support voice cloning.
**Future engines:** Additional TTS/STT engines supported by `any-tts` or other libraries (Kokoro, Qwen3-TTS, VibeVoice, Voxtral, etc.)

---

## Features

### Voice Profiles
- Create and manage reusable voice profiles with name, description, language, reference audio, reference text, instructions, and default engine
- Record audio directly in the app (up to 15 seconds) or upload an existing audio file
- Profiles persist in local SQLite database

### Voice Clone (Generation)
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
| Desktop Shell | Tauri 2.0 (latest) |
| Rust Backend | Poem web framework + poem-openapi |
| TTS/STT Engine | `omnivoice-rs` (OmniVoice via Candle) |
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
│                          │          │           ││
│                          │  ┌───────▼────────┐  ││
│                          │  │ omnivoice-rs   │  ││
│                          │  │  (OmniVoice,   │  ││
│                          │  │   Candle ML)   │  ││
│                          │  └───────┬────────┘  ││
│                          │          │           ││
│                          │  ┌───────▼────────┐  ││
│                          │  │  SQLite (sqlx) │  ││
│                          │  │  + File System │  ││
│                          │  └────────────────┘  ││
│                          └──────────────────────┘│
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
│   └── src/
│       ├── main.rs               # Tauri app entry + Poem server startup
│       ├── commands/             # Tauri IPC commands (file I/O, audio, OS)
│       │   ├── mod.rs
│       │   ├── audio.rs          # Recording, playback control
│       │   └── fs.rs             # File dialog, path utilities
│       ├── api/                  # Poem HTTP API handlers
│       │   ├── mod.rs
│       │   ├── profiles.rs
│       │   ├── generations.rs
│       │   ├── stories.rs
│       │   └── models.rs
│       ├── services/             # Business logic
│       │   ├── mod.rs
│       │   ├── voice_service.rs  # Generation queue, omnivoice-rs integration
│       │   ├── profile_service.rs
│       │   ├── story_service.rs
│       │   └── model_service.rs
│       ├── db/                   # SQLite layer
│       │   ├── mod.rs
│       │   ├── migrations/       # SQL migration files
│       │   ├── models.rs         # DB struct definitions
│       │   └── queries.rs
│       └── audio/                # Audio utilities
│           ├── mod.rs
│           ├── recorder.rs       # cpal recording
│           ├── player.rs         # rodio playback
│           └── merger.rs         # Story audio combining
│
├── src/                          # React/TypeScript frontend
│   ├── pages/                    # Vike page components
│   │   ├── index/                # Voice Clone (home)
│   │   ├── profiles/             # Voice Profiles management
│   │   ├── history/              # Generation history
│   │   ├── stories/              # Stories feature
│   │   └── models/               # Model manager
│   ├── components/               # Shared UI components
│   │   ├── layout/               # Sidebar, header, layout wrapper
│   │   ├── audio/                # AudioPlayer, Waveform, Recorder
│   │   ├── profile/              # ProfileCard, ProfileForm
│   │   ├── generation/           # GenerationForm, GenerationCard
│   │   ├── story/                # StoryCard, StoryTimeline
│   │   └── ui/                   # Generic: Button, Modal, Badge…
│   ├── hooks/                    # Custom React hooks
│   │   ├── useAudioPlayer.ts     # Global single-instance player
│   │   ├── useRecorder.ts        # Audio recording (via Tauri cmd)
│   │   └── useGenerationQueue.ts # Poll / SSE generation status
│   ├── lib/                      # API client, utilities
│   │   ├── api.ts                # Typed fetch wrapper
│   │   ├── store.ts              # Zustand global store
│   │   └── utils.ts
│   ├── types/                    # Shared TypeScript types
│   │   └── index.ts
│   └── styles/
│       └── global.css            # Tailwind + daisyUI base
│
├── docs/                         # Project documentation
│   ├── features/                 # Feature specifications
│   ├── technical/                # Architecture & technical docs
│   ├── coding/                   # Coding standards & patterns
│   └── rules/                    # Project rules & constraints
│
├── .agent/                       # Antigravity Agent Configuration
│   ├── skills/                   # 176 AI agent skill documents
│   ├── agents/                   # 2 Expert agent definitions
│   ├── workflows/                # 15 Automated workflows
│   └── rules/                    # 13 System & project rules
│
├── package.json
├── pnpm-lock.yaml
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── Makefile                      # Dev/build/release shortcuts
```

---

## Requirements

### System Requirements (Development)
- **Rust** 1.85+ (stable) with `cargo`
- **Node.js** 20+ and **pnpm** 9+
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

# 2. Install frontend dependencies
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

```bash
# Bump version (updates Cargo.toml + package.json + tauri.conf.json)
make version VERSION=1.2.0

# Build release artifacts for all platforms (CI/CD driven)
make release

# Sign and notarize (macOS)
make notarize
```

---

## Contributing

See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) for setup, coding standards, branch strategy, and PR guidelines.

---

## License

MIT — see [LICENSE](LICENSE).
