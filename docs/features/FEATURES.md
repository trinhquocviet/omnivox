# Feature Specifications

> Detailed behavioral requirements for every feature in OmniVox.

---

## F-01 — Voice Profiles

### Overview
Voice Profiles are reusable voice identity configurations that users create once and reference during voice generation. They act as saved "speaker configurations."

### Data Model

| Field | Type | Required | Constraints |
|---|---|---|---|
| `id` | UUID | auto | primary key |
| `title` | string | yes | 1–100 chars |
| `description` | string | no | max 500 chars |
| `language` | string | yes | must be in OmniVoice supported language list |
| `ref_audio_path` | string | yes | path to local audio file |
| `ref_text` | string | no | transcript of ref audio; max 500 chars |
| `instruct` | string | no | style instruction for the engine; max 300 chars |
| `default_engine` | enum | yes | default: `omnivoice` |
| `created_at` | datetime | auto | |
| `updated_at` | datetime | auto | |

### Behaviors

**Create Profile**
- User opens "New Profile" form
- All required fields must be filled before save
- Reference audio can be sourced by:
  - **File Upload**: user picks an audio file (WAV, MP3, FLAC, OGG accepted); file is copied to app data directory
  - **In-App Recording**: user presses Record, speaks, presses Stop — recording is limited to **15 seconds**; a trim warning appears if user goes over 10 seconds
- Saving validates: title uniqueness (warn but allow), ref_audio exists on disk, language is valid
- On save, profile appears immediately in the profiles list

**List Profiles**
- Displayed as cards in a grid layout
- Each card shows: title, language badge, engine badge, description excerpt, created date
- Search/filter by title or language

**Edit Profile**
- All fields editable
- Replacing ref audio follows same upload/record flow
- Editing does not retroactively affect existing generation history entries that referenced this profile

**Delete Profile**
- Confirmation dialog required
- Deletion does NOT delete generation history records that referenced this profile (they retain a snapshot of the profile data used)

### Recording Constraints
- Max recording length: **15 seconds** (hard stop)
- Minimum length for usable voice clone: 3 seconds (soft warning only)
- Format: WAV 16-bit 44.1kHz stored internally
- Visual waveform preview after recording

---

## F-02 — Generate (Voice Clone)

**Status**: Defined

The Generate page is the primary synthesis interface. Users select a voice profile, optionally override parameters, type their text, and submit a generation request.

### Form Fields

| Field | Pre-fill Source | User Editable |
|---|---|---|
| Voice Profile | user select | yes (dropdown) |
| Text to synthesize | (empty) | yes — required |
| Language | from profile | yes |
| Reference Audio | from profile | yes |
| Reference Text | from profile | yes |
| Instructions | from profile | yes |
| Engine | from profile default | yes |
| CFG Scale | engine default | yes (advanced toggle) |
| Max Tokens | engine default | yes (advanced toggle) |

### Behaviors

**Profile Selection**
- Selecting a profile pre-fills all overridable fields
- User can modify any field without saving back to the profile
- "Use Profile Defaults" button resets overrides to profile values

**Submission**
- Pressing "Generate" validates:
  - Text is not empty
  - Language is selected
  - Reference audio exists
- A background Tokio task is spawned (does not block UI)
- The form **resets immediately** after successful submission (text clears, other fields retain last values for quick re-use)
- A toast notification confirms submission with a link to the History entry

**Generation State Machine**
```
PENDING → RUNNING → COMPLETED
                  → FAILED
PENDING → CANCELLED (user action)
RUNNING → CANCELLED (user action — stops the inference task)
COMPLETED → REGENERATING → COMPLETED (user action)
```

**Concurrency**
- Multiple generations can be queued simultaneously
- The Rust backend processes them via a bounded task queue (configurable, default: 2 concurrent)

---

## F-03 — Generation History

**Status**: Implemented

### Overview
Every generation job (past or present) is stored and visible in a chronological list.

### Data Model

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `profile_id` | UUID? | nullable — user may have deleted profile |
| `profile_snapshot` | JSON | full copy of profile params at generation time |
| `text` | string | text that was synthesized |
| `language` | string | |
| `engine` | string | |
| `status` | enum | pending / running / completed / failed / cancelled |
| `output_path` | string? | path to generated audio file |
| `error_message` | string? | if failed |
| `duration_ms` | int? | audio duration when completed |
| `created_at` | datetime | |
| `completed_at` | datetime? | |
| `additional_settings` | JSON | inference_steps, guidance_scale, speed, duration, denoise, preprocess_prompt, postprocess_output |

### Behaviors

**List View**
- Entries sorted by `created_at` descending (newest first)
- Each entry shows: status badge, text excerpt (80 chars), language, engine, date, duration
- Live status updates without page refresh (polling every 2s or SSE from Rust backend)
- Filter by: status, language, engine, date range

**Entry Actions**

| Action | Available When | Behavior |
|---|---|---|
| **Play** | status = completed | Plays audio; replaces any currently playing audio |
| **Stop** | audio is playing | Stops playback |
| **Cancel** | status = pending or running | Sends cancel signal; sets status = cancelled |
| **Regenerate** | status = completed / failed / cancelled | Creates new generation job with same parameters |
| **Delete** | any status | Confirmation required; deletes DB record AND audio file on disk |

**Audio Player Constraint**
- Only one audio can play at a time globally across the entire app
- Starting playback on any entry stops any other currently playing audio

---

## F-04 — Stories

### Overview
Stories let users group generated audio clips, arrange them in sequence, and combine them into a single merged audio file.

### Data Model

**Story**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `title` | string | 1–100 chars |
| `description` | string? | |
| `created_at` | datetime | |
| `updated_at` | datetime | |

**StoryClip** (join table / ordered list)

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `story_id` | UUID | foreign key |
| `generation_id` | UUID | foreign key to generation history |
| `position` | int | 0-indexed order |
| `gap_ms` | int | silence gap before this clip (default: 0) |

### Behaviors

**Create Story**
- User provides title (required) and optional description
- Story is created empty

**Add Clips to Story**
- From History view, user can "Add to Story" from the context menu of a completed generation
- A story picker dialog appears; user selects the target story
- Clip is appended at the end (highest position)
- Alternatively, inside the Story view, user can browse/search history and add

**Audio Editor**
- Clips displayed as ordered rows with drag-and-drop reordering
- Each clip shows: text excerpt, voice profile name, language, duration
- User can set gap (silence) before each clip (in milliseconds)
- Per-clip actions: Play clip, Remove from story

**Combine / Export**
- "Build Story Audio" button triggers a Rust job that:
  1. Reads all clips in order
  2. Inserts silence gaps between clips
  3. Concatenates all WAV audio
  4. Outputs a single WAV/MP3 file
- Progress bar shown during build
- On completion, a player appears to preview the full story audio
- Export to user-chosen folder via OS file dialog

---

## F-05 — Model Manager

### Overview
Users can download TTS and STT model files to local storage for offline inference. OmniVoice is the primary supported model family.

### Data Model

| Field | Type | Notes |
|---|---|---|
| `id` | string | e.g., `omnivoice-base`, `omnivoice-large` |
| `name` | string | display name |
| `engine` | string | `omnivoice`, `kokoro`, `qwen3-tts`, etc. |
| `type` | enum | `tts`, `stt`, `transcribe` |
| `size_bytes` | int64 | download size |
| `local_path` | string? | null if not downloaded |
| `status` | enum | `available` / `downloading` / `downloaded` / `error` |
| `download_progress` | float? | 0.0–1.0 |
| `version` | string | |
| `languages` | string[] | supported languages |
| `description` | string | |
| `source_url` | string | HuggingFace or direct URL |

### Behaviors

**Model List**
- Grouped by engine, then by type
- Downloaded models shown with green badge and disk size
- Non-downloaded models show "Download" button
- Model cards show: name, type badge, engine, supported languages, size

**Download**
- Clicking Download starts a Rust async download task
- Progress bar updates in real-time
- Download can be paused/cancelled (if server supports range requests) or at least cancelled
- Files stored in `{app_data_dir}/models/{engine}/{model_id}/`

**Delete**
- Confirmation required
- Deletes local model files
- If a Voice Profile uses this model as default, a warning is shown but deletion is allowed

**Active Model Selection**
- User can mark a downloaded model as "active" for each engine type
- Active model is used for new generations with that engine

---

## F-06 — Audio Playback (Global)

### Overview
A globally managed audio player ensures only one sound plays at a time across the entire application.

### Behaviors
- A single `AudioPlayer` context is mounted at the app root
- Any component can request playback via the `useAudioPlayer` hook
- Requesting playback while something is already playing: immediately stops current audio, starts new audio
- Player state exposed: `{ currentId, status: 'idle'|'playing'|'paused', progress, duration }`
- Controls: play, pause, stop, seek (click on waveform / progress bar)
- Mini player bar shown at the bottom of the screen whenever audio is loaded

---

## F-07 — Settings

### Overview
App-level configuration panel.

### Settings

| Setting | Type | Default | Notes |
|---|---|---|---|
| `app_data_dir` | path | OS default | Where profiles, audio, DB are stored |
| `max_concurrent_jobs` | int | 2 | 1–8 |
| `default_engine` | string | `omnivoice` | |
| `default_language` | string | `auto` | |
| `audio_output_format` | enum | `wav` | wav / mp3 |
| `audio_sample_rate` | int | 44100 | |
| `theme` | enum | `system` | light / dark / system |
| `language_ui` | string | `en` | app UI locale |

---

## Language Support

OmniVoice supports 600+ languages. The UI will expose the following curated list initially (expandable):

`auto`, `en` (English), `zh` (Chinese), `ja` (Japanese), `ko` (Korean), `de` (German), `fr` (French), `es` (Spanish), `pt` (Portuguese), `ru` (Russian), `it` (Italian), `vi` (Vietnamese), `th` (Thai), `ar` (Arabic), `hi` (Hindi), `id` (Indonesian), `ms` (Malay), `nl` (Dutch), `pl` (Polish), `tr` (Turkish)

The full OmniVoice language list will be loaded dynamically from the `omnivoice-rs` crate metadata.

---

## F-08 — App Status

### Overview
A global unified status system that tracks the state of the backend (running generation jobs, downloading models) and engine readiness.

### Behaviors
- **Background Tracking:** A Rust service aggregates status from DB tables (`model_downloads`, `generation_history`).
- **Live Updates:** Pushed to the frontend via a unified SSE stream (`/api/v1/status/events`).
- **UI Visibility:** A small status widget at the bottom of the sidebar shows engine readiness (e.g., "OmniVoice: ready") and the count/description of active jobs (e.g., "Tasks (1): Generating...").

---

## F-09 — Engine Sync

### Overview
A startup handshake that ensures the frontend uses the backend's canonical definitions for engines, IDs, and supported languages.

### Behaviors
- **Canonical Registry:** The backend exposes `/api/v1/engines` detailing supported engines and their current status. The base metadata (IDs, names, supported languages) is loaded directly from universal JSON files in `shared/data/`.
- **Startup Sync:** The frontend fetches this on mount and caches it in a Zustand store.
- **ID Normalization:** Inconsistencies like `OmniVoice` vs `omnivoice` are resolved transparently by the frontend store.
- **Language Truth:** The frontend imports the exact same JSON files from `shared/data/` for its internal fallback logic, guaranteeing it perfectly matches the backend without duplicating the 600+ language arrays in TypeScript.
