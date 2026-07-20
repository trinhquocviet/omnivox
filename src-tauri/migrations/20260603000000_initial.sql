-- ======================
-- 1. Audio Profiles
-- ======================
CREATE TABLE IF NOT EXISTS audio_profiles (
    id              TEXT PRIMARY KEY,           -- UUID v4
    title           TEXT NOT NULL,
    description     TEXT,
    language        TEXT NOT NULL,              -- e.g. "en", "zh", "auto"
    ref_audio_path  TEXT NOT NULL,              -- absolute path on disk
    ref_text        TEXT,                       -- transcript of ref audio
    instruct        TEXT,                       -- engine style instruction
    default_engine  TEXT NOT NULL DEFAULT 'omnivoice',
    created_at      TEXT NOT NULL,              -- ISO 8601
    updated_at      TEXT NOT NULL
);

CREATE INDEX idx_profiles_language ON audio_profiles(language);

-- ======================
-- 2. Models
-- ======================
CREATE TABLE IF NOT EXISTS models (
    id                TEXT PRIMARY KEY,
    name              TEXT NOT NULL,
    description       TEXT,
    hf_link           TEXT NOT NULL UNIQUE,
    created_at        TEXT NOT NULL,
    is_locked         INTEGER NOT NULL DEFAULT 0,
    status            TEXT NOT NULL DEFAULT 'not_downloaded',
    download_progress REAL,
    local_path        TEXT,
    downloaded_at     TEXT
);

CREATE TRIGGER prevent_locked_model_delete
BEFORE DELETE ON models
FOR EACH ROW
WHEN OLD.is_locked = 1
BEGIN
    SELECT RAISE(ABORT, 'Cannot delete a locked model');
END;

-- ======================
-- 3. Generations
-- ======================
CREATE TABLE IF NOT EXISTS generations (
    id                  TEXT PRIMARY KEY,
    profile_snapshot    TEXT NOT NULL,          -- JSON snapshot of profile at generation time
    model_snapshot      TEXT NOT NULL,          -- JSON snapshot of model at generation time
    additional_settings TEXT,                   -- JSON additional TTS settings
    status              TEXT NOT NULL DEFAULT 'pending',
    error_message       TEXT,
    duration_ms         INTEGER,
    created_at          TEXT NOT NULL,
    completed_at        TEXT
);

CREATE INDEX idx_generations_status ON generations(status);

-- ======================
-- 4. Audio Syntheses
-- ======================
CREATE TABLE IF NOT EXISTS audio_syntheses (
    id              TEXT PRIMARY KEY,
    generation_id   TEXT NOT NULL,
    output_path     TEXT NOT NULL,
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    name            TEXT,
    text            TEXT NOT NULL,
    language        TEXT NOT NULL,
    status          TEXT NOT NULL,
    profile_id      TEXT,
    FOREIGN KEY (generation_id) REFERENCES generations(id) ON DELETE CASCADE,
    FOREIGN KEY (profile_id)    REFERENCES audio_profiles(id) ON DELETE SET NULL
);

CREATE INDEX idx_audio_syntheses_generation ON audio_syntheses(generation_id);
CREATE INDEX idx_audio_syntheses_profile    ON audio_syntheses(profile_id);

-- ======================
-- 5. Stories
-- ======================
CREATE TABLE IF NOT EXISTS stories (
    id               TEXT PRIMARY KEY,
    title            TEXT NOT NULL,
    description      TEXT,
    built_audio_path TEXT,                     -- null until "Build" is triggered
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL
);

-- ======================
-- 6. Story Clips
-- ======================
CREATE TABLE IF NOT EXISTS story_clips (
    id                 TEXT PRIMARY KEY,
    story_id           TEXT NOT NULL,
    audio_synthesis_id TEXT NOT NULL,
    position           INTEGER NOT NULL,
    gap_ms             INTEGER NOT NULL DEFAULT 0,
    trim_start_ms      INTEGER NOT NULL DEFAULT 0,
    trim_end_ms        INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (story_id)           REFERENCES stories(id)           ON DELETE CASCADE,
    FOREIGN KEY (audio_synthesis_id) REFERENCES audio_syntheses(id)   ON DELETE CASCADE,
    UNIQUE (story_id, position)
);

CREATE INDEX idx_story_clips_story ON story_clips(story_id, position);
CREATE INDEX idx_story_clips_audio ON story_clips(audio_synthesis_id);

-- ======================
-- 7. Story Resources
-- ======================
CREATE TABLE IF NOT EXISTS story_resources (
    id                 TEXT PRIMARY KEY,
    story_id           TEXT NOT NULL,
    audio_synthesis_id TEXT NOT NULL,
    name               TEXT NOT NULL,
    created_at         TEXT NOT NULL,
    FOREIGN KEY (story_id)           REFERENCES stories(id)           ON DELETE CASCADE,
    FOREIGN KEY (audio_synthesis_id) REFERENCES audio_syntheses(id)   ON DELETE CASCADE,
    UNIQUE (story_id, audio_synthesis_id)
);

-- ======================
-- 8. App Settings
-- ======================
CREATE TABLE IF NOT EXISTS app_settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL                        -- JSON value
);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Default application settings
INSERT OR IGNORE INTO app_settings (key, value) VALUES
    ('max_concurrent_jobs', '2'),
    ('default_engine',      '"omnivoice"'),
    ('default_language',    '"auto"'),
    ('audio_output_format', '"wav"'),
    ('theme',               '"system"');

-- Built-in OmniVoice model (locked – cannot be deleted by user)
INSERT OR IGNORE INTO models (id, name, description, hf_link, created_at, is_locked, status)
VALUES (
    'omnivoice',
    'OmniVoice',
    'OmniVoice is a massively multilingual zero-shot text-to-speech (TTS) model supporting over 600 languages. Built on a novel diffusion language model-style architecture, it delivers high-quality speech with superior inference speed, supporting voice cloning and voice design.',
    'k2-fsa/OmniVoice',
    datetime('now'),
    1,
    'not_downloaded'
);
