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

## Technical Architecture

OmniVox uses a modern tech stack (React, Rust, Tauri) and a sidecar pattern to execute OmniVoice.
For detailed information on the Tech Stack, Architecture diagram, and Folder Structure, please see:
 [docs/technical/ARCHITECTURE.md](docs/technical/ARCHITECTURE.md)

---

## Requirements

### System Requirements (Development)
- **Rust** 1.85+ (stable) with `cargo`
- **Node.js** 20+ and **bun**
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
bun install

# 3. Fetch Rust dependencies (this also compiles Candle — takes a few minutes first time)
cargo fetch

# 4. Copy environment config
cp .env.example .env
```

---

## Development

```bash
# Start Tauri dev mode (launches Vite + Tauri simultaneously)
bun run tauri dev

# Web only
bun run dev

# Rust backend only (useful for API testing)
cargo run --bin omnivox-server
```

---

## Build

```bash
# Production build (outputs to src-tauri/target/release/bundle/)
bun run tauri build

# Debug build (faster, includes devtools)
bun run tauri build --debug

# Web only
bun run build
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
bun run test

# With coverage
bun run test:coverage
```

---

## AI Agent System

OmniVox is powered by a Unified, Scale-Adaptive Multi-Agent System orchestration layer containing specialist agents, skill modules, and standard workflows.
For comprehensive details on the agent system architecture, optimization suites, and available skills, please see:
 [.agents/ARCHITECTURE.md](.agents/ARCHITECTURE.md)

## Contributing

See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) for setup, coding standards, branch strategy, and PR guidelines.

---

## License

MIT — see [LICENSE](LICENSE).

---

## Disclaimer

This application is provided "as is", without warranty of any kind. Use **AT YOUR OWN RISK**. The authors or copyright holders shall not be liable for any claim, damages, or other liability arising from, out of, or in connection with the software or the use or other dealings in the software.
