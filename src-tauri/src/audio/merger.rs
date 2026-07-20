use anyhow::{Context, Result};
use std::path::{Path, PathBuf};

pub struct MergeClipItem {
    pub audio_path: PathBuf,
    pub gap_ms: u32,
    pub trim_start_ms: u32,
    pub trim_end_ms: u32,
}

/// Merges multiple WAV files into a single WAV file with specified silence gaps between them.
/// Assumes all input files have the same sample rate and channels (e.g. 44100Hz, Mono).
pub fn merge_story_clips(clips: &[MergeClipItem], output_path: &Path) -> Result<()> {
    if clips.is_empty() {
        return Err(anyhow::anyhow!("No clips to merge"));
    }

    // Read the first clip to get the spec
    let first_reader = hound::WavReader::open(&clips[0].audio_path)
        .with_context(|| format!("Failed to open first clip: {:?}", clips[0].audio_path))?;
    let spec = first_reader.spec();

    let mut writer = hound::WavWriter::create(output_path, spec)
        .with_context(|| format!("Failed to create output file: {:?}", output_path))?;

    for clip in clips {
        // 1. Add silence for gap_ms
        let gap_samples = (clip.gap_ms as u64 * spec.sample_rate as u64) / 1000;
        let gap_samples = gap_samples * spec.channels as u64; // Account for channels

        // Write zeros based on the sample format
        match spec.sample_format {
            hound::SampleFormat::Int => {
                for _ in 0..gap_samples {
                    writer.write_sample(0i32)?;
                }
            }
            hound::SampleFormat::Float => {
                for _ in 0..gap_samples {
                    writer.write_sample(0.0f32)?;
                }
            }
        }

        // 2. Append the actual audio clip
        let mut reader = hound::WavReader::open(&clip.audio_path)
            .with_context(|| format!("Failed to open clip: {:?}", clip.audio_path))?;

        // Validate spec matches
        let current_spec = reader.spec();
        if current_spec.sample_rate != spec.sample_rate || current_spec.channels != spec.channels {
            return Err(anyhow::anyhow!(
                "Mismatched audio format in clip: {:?}. Expected {}Hz {} channels, got {}Hz {} channels",
                clip.audio_path,
                spec.sample_rate,
                spec.channels,
                current_spec.sample_rate,
                current_spec.channels
            ));
        }

        // Calculate trim samples
        let trim_start_samples = ((clip.trim_start_ms as f64 * spec.sample_rate as f64) / 1000.0) as u64;
        let trim_end_samples = ((clip.trim_end_ms as f64 * spec.sample_rate as f64) / 1000.0) as u64;
        
        let total_clip_samples = reader.duration() as u64; // frames (independent of channels)
        // Ensure we don't underflow
        let end_sample_limit = if total_clip_samples > trim_end_samples {
            total_clip_samples - trim_end_samples
        } else {
            0
        };

        // For hound, reader.samples() iterates through all samples (channels interleaved).
        // A single "frame" consists of `spec.channels` samples.
        let start_sample_idx = trim_start_samples * spec.channels as u64;
        let end_sample_idx = end_sample_limit * spec.channels as u64;
        
        let mut current_sample_idx = 0;

        match spec.sample_format {
            hound::SampleFormat::Int => {
                for sample in reader.samples::<i32>() {
                    if current_sample_idx >= start_sample_idx && current_sample_idx < end_sample_idx {
                        writer.write_sample(sample?)?;
                    }
                    current_sample_idx += 1;
                }
            }
            hound::SampleFormat::Float => {
                for sample in reader.samples::<f32>() {
                    if current_sample_idx >= start_sample_idx && current_sample_idx < end_sample_idx {
                        writer.write_sample(sample?)?;
                    }
                    current_sample_idx += 1;
                }
            }
        }
    }

    writer.finalize().context("Failed to finalize WAV output")?;

    Ok(())
}
