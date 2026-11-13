# Health data privacy

**Question:** Mediconnect stores medical reports, dates of birth and appointment history of people in India. What do the law and the telemedicine rules expect, and what must change in the product?

> This is an engineering reading of public documents, not legal advice. Before launch, have a lawyer review the consent text and the data processing setup.

## What applies

| Source | What it asks for (in engineering terms) |
|---|---|
| **Digital Personal Data Protection Act, 2023** (DPDP) | Process personal data only for a stated purpose with the person's consent; let them withdraw consent, access, correct and erase their data; keep reasonable security safeguards; report breaches; erase data once the purpose is served. |
| **Telemedicine Practice Guidelines, 2020** | Registered medical practitioners only; identify both doctor and patient; patient consent for the consultation; doctor keeps a record of the consultation (notes, reports, prescriptions). |
| **ABDM (Ayushman Bharat Digital Mission)** | Optional for now: health records linked to an ABHA id, shared through consent artefacts. A future integration path for records. |

## Gap analysis

| Requirement | Mediconnect today | Gap |
|---|---|---|
| Purpose + consent at sign-up | Patient sign-up has no consent screen; doctors tick `concent` | Add explicit, purpose-specific consent for patients; store version and time |
| Consent per sharing | Grant per document per doctor exists in the model | No UI calls it; expiry not enforced |
| Withdraw consent / revoke access | No revoke route | `DELETE /records/:id/access/:doctorId` |
| Right to access and erase | No export or delete account | Export (JSON + files) and delete-account flow with file deletion on Cloudinary |
| Security safeguards | bcrypt, CORS allow-list | Public file URLs, leaked hashes, client-side secrets (see [Security audit](01-security-audit.md)) |
| Breach detection | No logs of access | Access log; alerting on unusual reads |
| Doctor verification | Self-registration | Registration number and manual check before listing |
| Consultation record | Appointment has status and reason only | Notes, consent, call start/end and prescription linked to the appointment |
| Data minimisation | Stores `govid` array, full `medicalHistory` strings at sign-up | Ask only what the purpose needs; make ID upload optional and encrypted |

## Design changes

1. **Consent ledger:** `Consents { user, purpose, version, givenAt, withdrawnAt }`; every feature that uses data checks the relevant consent.
2. **Records service:** private storage, signed URLs, per-doctor grants with expiry, revoke, and an append-only `AccessLog`.
3. **Account lifecycle:** export my data; delete my account (hard delete files, anonymise appointments kept for the doctor's legal record, log a tombstone).
4. **Doctor onboarding:** registration number, council, document upload, admin approval, a `verified` flag shown on the profile.
5. **Minimise:** drop `age` (derive from DOB), make government ID optional and encrypted at rest.

## Decision

Privacy work is **launch-blocking** for real patients. Ship the records service (signed URLs, expiry, revoke, access log) and the consent ledger first; the account export/delete flow next; ABDM integration later as a feature, not a requirement.
