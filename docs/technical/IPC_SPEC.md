# Tauri IPC Specification

> **Note:** The OmniVox React frontend communicates **exclusively** with the Rust backend via Tauri IPC Commands (`invoke`) and Events (`listen`). The HTTP API (via Poem) is reserved for sidecar communication and external integrations, and is not consumed by the React UI.

This document provides a high-level overview of the available IPC commands and events. All commands are invoked using `@tauri-apps/api/core` `invoke`.

---

## 1. Profiles

Commands for managing voice profiles (languages, instructions, reference audio, etc.).

- `get_profiles`: Fetch a paginated list of all voice profiles.
- `get_profile`: Fetch a single profile by its ID.
- `create_profile`: Create a new voice profile with associated reference audio and configuration.
- `update_profile`: Update an existing voice profile's metadata or settings.
- `delete_profile`: Delete a voice profile (does not delete associated generation history).

---

## 2. Syntheses (Generations)

Commands for submitting and managing TTS generation tasks.

- `get_generations`: Fetch a paginated list of generation history across all profiles.
- `get_audio_syntheses`: Alias for fetching syntheses specifically linked to models/engines.
- `create_audio_synthesis`: Submit a new TTS generation task to the queue (previously `generate`).
- `get_audio_synthesis_by_id`: Retrieve the status and details of a specific generation task.
- `delete_audio_synthesis`: Remove a generation record and delete its associated audio file from disk.
- `cancel_audio_synthesis`: Cancel a pending or running generation task in the queue.
- `regenerate_audio_synthesis`: Regenerate a synthesis using an existing configuration.
- `download_audio_synthesis`: Trigger a download/export of the generated `.wav` file to the user's OS file system.
- *(Note: Legacy alias commands like `get_audio_syntheses_alias`, `delete_audio_synthesis_alias`, and `cancel_audio_synthesis_alias` may also be present for backward compatibility).*

---

## 3. Stories

Commands for managing multi-clip audio stories and the story editor timeline.

- `get_stories`: List all saved stories.
- `create_story`: Initialize a new blank story.
- `get_story`: Retrieve a story along with its metadata.
- `update_story`: Update a story's title, description, or global settings.
- `delete_story`: Delete a story and its associated clip layout.
- `add_story_clip`: Add a generated synthesis clip to a story's timeline.
- `remove_story_clip`: Remove a specific clip from a story.
- `reorder_story_clips`: Update the sequence and gaps (`gap_ms`) of clips within a story.
- `build_story`: Trigger the backend audio merger to combine all clips into a single continuous audio file.
- `export_story`: Save the final built `.wav` or `.mp3` to the user's OS.
- `get_story_resources` / `add_story_resource` / `remove_story_resource`: Manage raw audio resources (unlinked to specific generations) for the story editor.

---

## 4. Models

Commands for managing downloaded TTS models and engines.

- `get_models_list`: List all available models, including their local download status.
- `add_model`: Register or trigger a download for a new model weight.
- `delete_model`: Remove a downloaded model from the local disk to free up space.

---

## 5. Audio & Status

Commands for reading files, querying system health, and sidecar integration.

- `read_audio_file`: Read a `.wav` file from disk and return its byte array for frontend playback (via Howler.js).
- `get_audio_duration_ms`: Utility command to quickly fetch the duration of an audio file without loading it completely into the frontend.
- `get_app_status`: Poll the global application status (e.g., active generation jobs, engine readiness).
- `load_omnivoice` / `unload_omnivoice`: Manually control the OmniVoice sidecar lifecycle.
- `get_sidecar_status`: Check if the Python FastAPI sidecar is running, starting, or errored.

---

## 6. Logger

Commands for logging frontend actions directly into the Rust backend's unified logging system.

- `track_action`: Send an action/event string to the Rust logger.
- `get_initial_logs`: Fetch recent logs when the settings/developer panel is opened.

---

## 7. Events (Listen)

The backend pushes real-time updates to the frontend via Tauri events. The frontend listens using `@tauri-apps/api/event` `listen`.

- `generation_progress`: Emits updates on active generation tasks (e.g., queue position, percentage complete, finished status).
- `model_progress`: Emits byte-level progress updates when a model is actively downloading.
- `sidecar_status`: Emits state changes (Running, Error) for the Python OmniVoice server, updating the global App Status widget.
