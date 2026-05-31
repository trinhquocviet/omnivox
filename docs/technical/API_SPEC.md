# API Specification

> Full HTTP REST API contract for the Poem backend. All endpoints are prefixed with `/api/v1`.

---

## Common Conventions

- **Content-Type**: `application/json` for all request/response bodies
- **Errors**: Standard error envelope `{ "error": "message", "code": "ERROR_CODE" }`
- **IDs**: UUIDs as strings (e.g., `"550e8400-e29b-41d4-a716-446655440000"`)
- **Dates**: ISO 8601 strings (e.g., `"2025-01-15T10:30:00Z"`)
- **Pagination**: `?page=1&per_page=50` (1-indexed); response includes `{ "data": [], "total": N, "page": N, "per_page": N }`

---

## Profiles

### `GET /api/v1/profiles`
List all voice profiles.

**Query params:** `?search=text&language=en`

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "My Voice",
      "description": "Optional desc",
      "language": "en",
      "ref_audio_path": "/app/data/profiles/uuid.wav",
      "ref_text": "Hello, this is a sample.",
      "instruct": "Speak calmly.",
      "default_engine": "omnivoice",
      "created_at": "2025-01-15T10:00:00Z",
      "updated_at": "2025-01-15T10:00:00Z"
    }
  ],
  "total": 1
}
```

---

### `POST /api/v1/profiles`
Create a new voice profile.

**Request:**
```json
{
  "title": "My Voice",
  "description": "Optional",
  "language": "en",
  "ref_audio_path": "/app/data/profiles/uploaded-uuid.wav",
  "ref_text": "Hello world.",
  "instruct": "Speak slowly.",
  "default_engine": "omnivoice"
}
```

**Response 201:** Created profile object.

**Errors:**
- `400 VALIDATION_ERROR` — missing required fields or invalid language
- `422 INVALID_AUDIO` — ref_audio_path does not exist

---

### `GET /api/v1/profiles/:id`
**Response 200:** Single profile object.
**Response 404:** `{ "error": "Profile not found" }`

---

### `PUT /api/v1/profiles/:id`
Update a profile. All fields optional (partial update).

**Response 200:** Updated profile object.

---

### `DELETE /api/v1/profiles/:id`
Delete a profile. Does NOT delete associated generation history.

**Response 204:** No content.

---

## Generations

### `GET /api/v1/generations`
List generation history.

**Query params:**
- `?status=completed` — filter by status (pending/running/completed/failed/cancelled)
- `?language=en`
- `?engine=omnivoice`
- `?page=1&per_page=50`
- `?sort=created_at_desc` (default) or `created_at_asc`

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "profile_id": "uuid or null",
      "profile_snapshot": { "title": "My Voice", "language": "en", ... },
      "text": "The quick brown fox",
      "language": "en",
      "engine": "omnivoice",
      "status": "completed",
      "output_path": "/app/data/generated/uuid.wav",
      "error_message": null,
      "duration_ms": 2340,
      "created_at": "2025-01-15T10:00:00Z",
      "completed_at": "2025-01-15T10:00:05Z"
    }
  ],
  "total": 42,
  "page": 1,
  "per_page": 50
}
```

---

### `POST /api/v1/generations`
Submit a new generation job.

**Request:**
```json
{
  "profile_id": "uuid (optional)",
  "text": "Hello world, this is voice synthesis.",
  "language": "en",
  "ref_audio_path": "/app/data/profiles/uuid.wav",
  "ref_text": "Hello.",
  "instruct": "Speak warmly.",
  "engine": "omnivoice",
  "cfg_scale": 2.5,
  "max_tokens": 4096
}
```

**Response 202 Accepted:**
```json
{
  "id": "uuid",
  "status": "pending",
  "created_at": "2025-01-15T10:00:00Z"
}
```

**Errors:**
- `400 VALIDATION_ERROR` — text is empty, language missing
- `422 AUDIO_NOT_FOUND` — ref_audio_path invalid

---

### `GET /api/v1/generations/:id`
Get a single generation entry.

**Response 200:** Full generation object (as in list).

---

### `DELETE /api/v1/generations/:id`
Delete a generation record AND the audio file on disk.

**Response 204:** No content.
**Errors:** `409 CANNOT_DELETE_RUNNING` — if status is `running`; cancel first.

---

### `POST /api/v1/generations/:id/cancel`
Cancel a pending or running generation.

**Response 200:**
```json
{ "id": "uuid", "status": "cancelled" }
```

**Errors:** `409 NOT_CANCELLABLE` — status is already completed/failed/cancelled.

---

### `POST /api/v1/generations/:id/regenerate`
Re-queue a generation with the same parameters.

**Response 202:** New generation object (different ID).

---

### `GET /api/v1/generations/events`
Server-Sent Events stream for live status updates.

**Content-Type:** `text/event-stream`

**Event format:**
```
event: generation_update
data: {"id":"uuid","status":"running","progress":0.4}

event: generation_update
data: {"id":"uuid","status":"completed","output_path":"/app/data/generated/uuid.wav","duration_ms":2340}
```

---

## Stories

### `GET /api/v1/stories`
List all stories.

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "My Audiobook Chapter 1",
      "description": null,
      "clip_count": 5,
      "built_audio_path": null,
      "created_at": "2025-01-15T10:00:00Z",
      "updated_at": "2025-01-15T10:00:00Z"
    }
  ],
  "total": 3
}
```

---

### `POST /api/v1/stories`
Create a story.

**Request:** `{ "title": "My Story", "description": null }`

**Response 201:** Created story object.

---

### `GET /api/v1/stories/:id`
Get a story with all its clips.

**Response 200:**
```json
{
  "id": "uuid",
  "title": "My Story",
  "description": null,
  "built_audio_path": null,
  "clips": [
    {
      "id": "uuid",
      "position": 0,
      "gap_ms": 500,
      "generation": { /* full generation object */ }
    }
  ],
  "created_at": "...",
  "updated_at": "..."
}
```

---

### `PUT /api/v1/stories/:id`
Update story metadata.

---

### `DELETE /api/v1/stories/:id`
Delete story and all clip associations (does NOT delete the underlying generation history entries).

---

### `POST /api/v1/stories/:id/clips`
Add a generation to a story.

**Request:**
```json
{
  "generation_id": "uuid",
  "gap_ms": 0
}
```

**Response 201:** `{ "clip_id": "uuid", "position": 5 }`

**Errors:** `422 GENERATION_NOT_COMPLETED` — only completed generations can be added.

---

### `DELETE /api/v1/stories/:id/clips/:clip_id`
Remove a clip from the story (does not delete the generation).

**Response 204.**

---

### `PATCH /api/v1/stories/:id/clips/reorder`
Reorder clips.

**Request:**
```json
{
  "clips": [
    { "id": "clip-uuid-1", "position": 0, "gap_ms": 0 },
    { "id": "clip-uuid-2", "position": 1, "gap_ms": 500 }
  ]
}
```

**Response 200:** Updated story with clips.

---

### `POST /api/v1/stories/:id/build`
Trigger audio merge job for the story.

**Response 202:**
```json
{ "job_id": "uuid", "status": "pending" }
```

Build progress available via `GET /api/v1/stories/events`.

---

### `GET /api/v1/stories/:id/audio`
Stream the built story audio file.

**Response 200:** `Content-Type: audio/wav` with file bytes.
**Response 404:** Audio not yet built.

---

### `GET /api/v1/stories/events`
SSE for story build job progress.

---

## Models

### `GET /api/v1/models`
List all models (catalog + local download status).

**Query params:** `?engine=omnivoice&type=tts&downloaded=true`

**Response 200:**
```json
{
  "data": [
    {
      "id": "omnivoice-base",
      "name": "OmniVoice Base",
      "engine": "omnivoice",
      "type": "tts",
      "size_bytes": 1073741824,
      "local_path": null,
      "status": "available",
      "download_progress": null,
      "version": "1.0.0",
      "languages": ["en", "zh", "ja", "..."],
      "description": "Base OmniVoice model — fast inference",
      "source_url": "https://huggingface.co/..."
    }
  ]
}
```

---

### `POST /api/v1/models/:id/download`
Start downloading a model.

**Response 202:** `{ "id": "omnivoice-base", "status": "downloading" }`

---

### `DELETE /api/v1/models/:id`
Delete local model files.

**Response 204.**

---

### `GET /api/v1/models/events`
SSE for download progress.

**Event format:**
```
event: model_progress
data: {"id":"omnivoice-base","progress":0.35,"bytes_downloaded":375809638,"total_bytes":1073741824}
```

---

## Health

### `GET /api/v1/health`
**Response 200:** `{ "status": "ok", "version": "0.1.0" }`
