# Port Management Configuration

This document outlines the standard practice for configuring and managing ports across the Omnivox application, which includes:
- **Vite Frontend** (React Web App)
- **Tauri Backend** (Rust / Poem Server)
- **Python Sidecar** (OmniVoice FastApi Server)

## Single Source of Truth

We use a single settings file named `omnivox.config.json` at the root of the project to define the ports for all services. Using a `.json` configuration file (instead of a strictly `.env` file) allows native integration with Vite (TypeScript), Tauri (Rust using `serde_json`), and Python without requiring external packages like `dotenv`.

```json
{
  "ports": {
    "frontend": 1420,
    "backend": 4892,
    "sidecar": 8000
  }
}
```

### 1. Frontend Configuration (`vite.config.ts`)

Vite reads `omnivox.config.json` at startup via Node's native `fs` module to dynamically bind the frontend development server:

```typescript
import fs from 'fs';
import { resolve } from 'path';

const configPath = resolve(__dirname, 'omnivox.config.json');
const omnivoxConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

export default defineConfig({
  server: {
    port: omnivoxConfig.ports.frontend,
    strictPort: true,
  }
});
```

*Note:* If you modify the `frontend` port in `omnivox.config.json`, make sure to manually update `devUrl` in `src-tauri/tauri.conf.json` so Tauri knows where to load the frontend during development.

### 2. Backend Configuration (Tauri / Rust)

The Tauri backend bakes the `omnivox.config.json` file into the binary at compile time via `include_str!`. This allows Rust to load the ports safely using `serde_json`:

```rust
#[derive(serde::Deserialize, Clone)]
pub struct OmnivoxConfig {
    pub ports: OmnivoxConfigPorts,
}

impl Default for OmnivoxConfig {
    fn default() -> Self {
        serde_json::from_str(include_str!("../../omnivox.config.json"))
            .expect("Failed to parse omnivox.config.json")
    }
}
```

This configuration is loaded in `src-tauri/src/lib.rs` and placed into the Tauri application state (`AppState`), ensuring that the Poem server and Python sidecar commands reference the correct ports:

- **Poem Server Binding:** Binds directly to `127.0.0.1:{backend_port}`.
- **Python Server Injection:** When starting the sidecar via `Command::new()`, Tauri passes the desired port to the sidecar as an environment variable (`PORT`).

### 3. Sidecar Configuration (Python / FastAPI)

The OmniVoice Python sidecar reads the port provided by Tauri via `os.environ`. This decouples Python from having to parse configuration files itself, adhering to the 12-Factor App design pattern:

```python
import os
import uvicorn

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="127.0.0.1", port=port, reload=False)
```

## How to Change Ports

1. Edit the `omnivox.config.json` file at the root.
2. If you change the `frontend` port, update the `devUrl` inside `src-tauri/tauri.conf.json`.
3. Restart the development environment. Note: Because Rust uses `include_str!`, changes to the config file will automatically trigger Cargo to recompile the backend.
