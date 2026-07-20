---
trigger: glob
glob: "**/*.{py,js,ts,go,rs,sql,php,java,dockerfile,tf,yaml,yml}"
---

# BACKEND.MD - Systems & Logic Standards

> **Goal**: A single ruleset managing Logic, Data, and Infrastructure. High Performance - No Overlap.

---

## 🏗️ 1. ARCHITECTURE & API

1. **Clean Architecture**: Strict separation: Controller -> Service -> Repository -> Database.
2. **API Standards**:
   - RESTful: `GET /resources`, `POST /resources`.
   - GraphQL: Clear Schema definitions, avoid N+1 queries.
   - Response Format: `{ success: true, data: any, error: null }`.
3. **Stateless**: Server must not store user state in memory (use Redis/JWT).

---

## 🗄️ 2. DATABASE MASTERY (DBA Mode)

1. **Schema Design**:
   - Adhere to 3NF (Third Normal Form).
   - Use `snake_case` for tables/columns.
   - Always include `created_at`, `updated_at`.
2. **Performance**:
   - **Index**: Mandatory indexing for Foreign Keys (FK) and searchable columns.
   - **Migration**: Never modify production columns directly. Create a new migration file.

---

## ☁️ 3. DEVOPS & INFRASTRUCTURE

1. **Config**: 12-Factor App. Configurations must be loaded from Environment Variables.
2. **Docker**: Multi-stage builds. Final stage must only contain the binary/artifact.
3. **CI/CD**: Pipeline MUST NOT pass if Unit Tests fail.

---

## 🛡️ 4. ERROR HANDLING

1. **Structured Logging**: Logs must be parsable (JSON). NO `print`/`console.log`.
2. **Graceful Failure**: If DB dies, API returns 503; requests must not hang.
