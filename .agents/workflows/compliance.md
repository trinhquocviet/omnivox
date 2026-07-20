---
description: Legal & Data Privacy Compliance (GDPR, HIPAA, SOC2).
---

## ⚖️ Legal & Compliance Control Process

Ensure your project meets global data safety standards.

### 1. Data Inventory
- Identify types of Personally Identifiable Information (PII) being collected.
- Verify the purpose of data usage.

### 2. Apply Compliance DNA
- Deploy `Privacy Policy` and `Terms of Service` from the `.shared/compliance` directory.
- Configure Cookie Consent and Data Deletion mechanisms.

### 3. Security Audit
- Auditor: `quality-control` or `security-auditor`.
- Verify data encryption (At rest & In transit).

### 4. Compliance Reporting
- Export a `COMPLIANCE_REPORT.md` file to hand over to clients/partners.

// turbo
`npx compliance-scanner .`
