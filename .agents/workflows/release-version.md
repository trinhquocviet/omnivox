---
description: Automatically update versions and sync all system documentation
---

# /release - Automated Version Release Protocol

This workflow uses the "Auto-Release Engine" to ensure all new versions are 100% synchronized across the entire file system.

## 📋 When to use

- When bumping the version (e.g., `4.0.3` -> `4.0.4`).
- When you want to ensure the Skills/Workflows counts in the README are perfectly accurate.
- Before pushing code to Git.

## ⚙️ Execution Process

### Step 1: Determine new version
Determine the next version number according to Semantic Versioning (Major.Minor.Patch).

### Step 2: Run Auto-Release Engine
// turbo
Agent will run the following command (replace `<version>` with the new version):
```bash
node .agents/scripts/auto-release.js <version>
```

**This script automatically:**
1. ✅ Finds and replaces the old version in `package.json`, `VERSION`, `MASTER_GUIDE.md`.
2. ✅ Recounts all Skills, Workflows, Rules, and Agents in the actual system.
3. ✅ Updates the exact counts in `README.md`, `README.vi.md`, and `SKILLS.md`.
4. ✅ Scans new files (A) in Git to list newly implemented features.

### Step 3: Update Changelog (Semi-manual)
The script will output a list of new files. Based on this, the Agent updates `CHANGELOG.md`:
- Copy the list of new features into the `### Added` section.
- Note any critical changes.

### Step 4: Review & Commit
After the script finishes, the Agent must:
1. Verify `git diff` to ensure everything is correct.
2. Commit with standard message: `release: v<version>`.
3. Create Tag and Push.

## 💡 Example

> **User**: "Release version 4.1.0 for me"
>
> **Agent**:
> 1. Runs `node .agents/scripts/auto-release.js 4.1.0`
> 2. Script reports: "Updated 4 files. Stats synced: 28 Skills."
> 3. New feature list: `malware-analyst`, `/release`.
> 4. Agent adds them to CHANGELOG.md.
> 5. Commits & Pushes.

---
**Benefit**: You will never forget to update a version number in a hidden file again!
