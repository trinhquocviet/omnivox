# Troubleshooting Guide

This document tracks known issues, their root causes, and recommended solutions for the OmniVox application.

## Microphone / Audio Input

### `Could not create a 'com.apple.webkit.microphone' sandbox extension` (macOS)
**Symptom:** 
When attempting to start recording, the console outputs a WebKit sandbox extension error, or a generic `NotReadableError`/`NotAllowedError`, even though the `Info.plist` and `Entitlements.plist` permissions are correctly configured.

**Cause:**
This is a known issue during Tauri macOS development. The macOS Transparency, Consent, and Control (TCC) system caches permission states. When the application sandbox is rebuilt frequently, the TCC database can become desynchronized with the active app container, resulting in a silent block of audio capabilities by the operating system.

**Solution:**
1. **Restart the Mac:** Restarting the computer clears the TCC cache and resolves the desynchronization.
2. Ensure you have the `com.apple.security.device.audio-input` entitlement present in `Entitlements.plist`.
3. Ensure you have the `NSMicrophoneUsageDescription` in `Info.plist`.

Note: This issue typically only manifests in the local development environment and rarely impacts signed release builds distributed to end users.
