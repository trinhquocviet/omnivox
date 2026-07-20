---
description: Master API Design & Documentation following OpenAPI 3.1 standards.
---

## 🛠️ API Design and Documentation Process

This workflow helps you build professional, secure, and easily integrated API systems.

### 1. Analysis & Specification (Design)
- Use tools like `api-patterns` and `api-documenter`.
- Initialize `swagger.yaml` or `openapi.json` following 3.1 standards.
- Define flows: Authentication (JWT/OAuth2), Error Handling (Standard codes).

### 2. Logic Implementation (Implementation)
- Worker: `senior-software-engineer-backend`.
- Apply `api-standards` from the DNA repository.
- Implement Dependency Injection and Separation of Concerns.

### 3. Verification & Security (Security Check)
- Auditor: `quality-control` or `security-auditor`.
- Check for common vulnerabilities: SQL Injection, Broken Object Level Authorization (BOLA).
- Validate Input/Output against the schema.

### 4. Publication (Documentation)
- Automatically generate professional documentation.
- Update API versioning in `CHANGELOG.md`.

// turbo
`npx rapid-api-gen --init`
