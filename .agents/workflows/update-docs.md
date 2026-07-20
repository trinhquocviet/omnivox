---
description: Automatically sync documentation when new features or system changes occur.
---

# /update-docs - Automatic Documentation Sync

$ARGUMENTS

---

## 🟢 PHASE 1: Change Detection
**Agent**: `project-manager`
**Mission**: Find the "Delta."
- **Action**: Scan `.agents/skills/`, `.agents/agents/`, and `.agents/workflows/`.
- **Action**: Compare counts and labels against existing documentation.

## 🟡 PHASE 2: Data Synthesis
**Agent**: `technical-engineer`
**Mission**: Build the "Source of Truth."
- **Action**: Calculate new statistics (Total Skills, Total Agents).
- **Action**: Generate short descriptions for any new components found.
- **DNA Link**: Follow `rules/docs-update.md` checklist.

## 🔵 PHASE 3: Surgical Update
**Agent**: `technical-engineer`
**Mission**: Propagate the changes.
- **Action**: Update `README.md`, `README.vi.md`, and all `*_GUIDE.md` files.
- **Action**: Run `node .agents/scripts/update-docs.js` if available.

## 🔴 PHASE 4: Integrity Audit
**Agent**: `quality-control`
**Mission**: Final Proofread.
- **Verification**: Ensure all links are clickable and stats are 100% accurate.
- **Reporting**: Report total items updated to the User.

---

## Sync Rules:
- **Bilingual**: Ensure all specified documentation files are updated.
- **Consistent Stats**: README counts must match the actual file counts in `.agents/`.
- **Clean Diff**: Only modify the relevant sections to keep history readable.

---

## Examples:
- `/update-docs`
- `/update-docs after adding 3 new skills`
- `/update-docs sync agent descriptions`
