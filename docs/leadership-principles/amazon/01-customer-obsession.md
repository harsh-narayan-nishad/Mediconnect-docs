# Customer Obsession

> Leaders start with the customer and work backwards. They work vigorously to earn and keep customer trust.

## What the interviewer listens for
- You talked to (or carefully observed) real users, not just the spec.
- You changed the product because of what you learned.
- You can name the customer's problem in their words.

## Mediconnect story — record access that expires

- **Situation:** Mediconnect let patients upload reports and planned to let doctors see them. The worry patients have about this is easy to state: "If I share my reports with one doctor for one visit, can they see everything forever?" [Say who you heard it from, or how you validated it.]
- **Task:** Design sharing that patients would actually use, without making doctors' work harder.
- **Action:** Worked backwards from the patient's sentence. Designed access per document and per doctor, with an optional expiry (`access: [{ doctor, accessExpiry }]`), and the QR code as the moment of sharing at the clinic. Wrote down the follow-up work honestly: expiry must be checked on every read, files must be private with signed URLs, and every access must be logged.
- **Result:** The data model supports time-boxed, per-doctor sharing, which a "share everything with my doctors" toggle would never have allowed. **Result (target):** expiry enforced on every read and private file URLs, tracked in the [production checklist](../../PRODUCTION_CHECKLIST.md). The lesson: in healthcare, trust is the feature.

## Follow-ups to prepare
- *How did you know this mattered?* — [Your evidence: conversations, feedback, or how you tested the idea.]
- *What did you not build yet?* — Enforcement of expiry and private file URLs. Say so.
- *How would you measure success?* — Share rate per patient and repeat sharing; complaints about unwanted access should be zero.
