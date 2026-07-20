---
trigger: always_on
---

# DOCS-UPDATE.MD - Documentation Sync Protocol

> **Goal**: Ensure documentation always syncs with actual code. Prevent outdated docs.

---

## 📋 1. DOCS UPDATE CHECKLIST

Whenever a new feature is added, the Agent MUST check and update the following files:

### A. When adding a new SKILL
- [ ] `SKILLS.md` - Add skill to the standard list
- [ ] `docs/SKILLS_GUIDE.md` - Add to appropriate group
- [ ] `README.md` - Update Skills count

### B. When adding a new WORKFLOW
- [ ] `docs/WORKFLOW_GUIDE.md` - Add instruction section
- [ ] `README.md` - Update Workflows count + add to `/command` list

### C. When adding a new RULE
- [ ] `docs/RULES_GUIDE.md` - Add to appropriate classification table (Auto/On-Demand).
- [ ] `README.md` - If it's a major feature → Add to features section

### D. When adding a new AGENT
- [ ] `docs/AGENTS_GUIDE.md` - Describe role and responsibilities
- [ ] `README.md` - Update Agents count if changed

---

## 🔄 2. AUTOMATED PROCESS

1. **Detect changes**: After creating a new file in `.agents/`
2. **Run script**: `node .agents/scripts/update-docs.js`
3. **Review output**: Script displays current metrics
4. **Manual Update**: Based on checklist above
5. **Commit docs**: Create a dedicated commit for docs

---

## 📊 3. STANDARD FORMAT

### In README (Stats Table):
```markdown
| **XX** Skill Modules | **XX** Specialist Agents | **XX** Workflows |
```

### In SKILLS_GUIDE:
```markdown
### 🛡️ Security Group
*   **`skill-name`**: Brief description of the skill
```

### In WORKFLOW_GUIDE:
```markdown
### `/workflow-name` - Brief title
- **When to use**: Use case description
- **Usage**: `/workflow-name [params]`
```

---

## ⚠️ 4. CRITICAL NOTES

1. **Keep metrics consistent**: Accurately count files.
2. **Concise descriptions**: 1 line per skill/workflow.
3. **Dedicated Commit**: Separate docs update into a dedicated commit for easy review.

---

## 🎯 5. GOALS

- Docs always accurately reflect 100% of current features.
- New users can understand the system just from the README.
- No undocumented "hidden features".
