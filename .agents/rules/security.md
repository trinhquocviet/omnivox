---
trigger: always_on
---

# SECURITY.MD - Security Guardrails

> **Goal**: Protect the system from common vulnerabilities and human error.

---

## 🚫 1. FORBIDDEN ACTIONS

1. **Hardcode Secrets**: 
   - Never write API Keys, Passwords, or Tokens directly into code.
   - Always use `process.env` or environment variables.
2. **Commit Token**: 
   - Check the `.gitignore` file before committing.
   - Ensure `.env` is listed in `.gitignore`.
3. **Delete Database**: 
   - Never execute `DROP TABLE` or delete `.sqlite` files without explicit user commands and THREE layers of confirmation.

---

## 🛡️ 2. CODING STANDARDS

1. **SQL Injection**:
   - Always use Parameterized Queries (or ORMs like Prisma/TypeORM/SeaORM).
   - Never concatenate strings directly into SQL statements.
2. **XSS (Cross-Site Scripting)**:
   - Sanitize all user/API input data.
   - Use libraries like `dompurify` when rendering raw HTML.
3. **Authentication**:
   - Always hash passwords (Bcrypt/Argon2).

---

## 🚨 3. INCIDENT PROTOCOL

Upon detecting a vulnerability or suspected secret exposure:
1. **STOP**: Halt all current tasks immediately.
2. **REPORT**: Notify the user immediately with a RED ALERT.
3. **MITIGATE**: Propose key rotation or immediate patching strategies.
