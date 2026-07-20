# SYSTEM-UPDATE.MD - Version Control Protocol

> **Goal**: Ensure absolute version consistency across the entire system.

---

## 🚫 1. ZERO-DRIFT POLICY

When the user requests to "update", "upgrade", or "push a new version", the Agent **MUST** synchronously update the following files at the same time:

1.  **`package.json`**: `version` field.
2.  **`README.md`**:
    *   Header: `### *Advanced Edition • vX.Y.Z Meta-Engine*`
    *   Section: `## ✨ The Premium Edge (vX.Y.Z)`
3.  **`README.vi.md`**:
    *   Header: `### *Phiên bản Nâng cao • vX.Y.Z Meta-Engine*`
    *   Section: `## ✨ Điểm khác biệt (Phiên bản vX.Y.Z)`
4.  **`docs/MASTER_OPERATIONS.md`**: Line `**Version**: X.Y.Z`
5.  **`docs/MASTER_OPERATIONS.vi.md`**: Line `**Version**: X.Y.Z`

**ABSOLUTELY NO** partial updates. A version is only considered "valid" when all these files match 100%.

---

## 🛠️ 2. AUTOMATION TOOL

To avoid human (or AI) error, use the provided script:

```bash
node scripts/bump.js <new-version>
# Example: node scripts/bump.js 4.1.9
```

This script automatically finds and replaces all required locations.

---

## 🚀 3. PUBLISHING CHECKLIST

After bumping the version, the standard release process is:

1.  **Commit**: `git commit -m "chore: release vX.Y.Z"`
2.  **Tag**: `git tag vX.Y.Z`
3.  **Push Code**: `git push`
4.  **Push Tag**: `git push origin vX.Y.Z` (Triggers CI/CD & GitHub Release)

---

## 4. HUMAN-IN-THE-LOOP PROTOCOL (CRITICAL)

> **Supreme Directive**: Absolutely **DO NOT** automatically push a new version (git tag / npm publish) without explicit approval from the User.

1.  **Standby Mode**: When coding finishes, only run tests and report.
2.  **Ask Permission**: Ask "Would you like me to release the new version (vX.Y.Z)?".
3.  **Execute**: Only run `scripts/bump.js` and git commands when the User replies "OK", "Push it", or "Approved".

---

> **Note**: If the user complains about old/new versions, check the 5 files in the top list immediately.
