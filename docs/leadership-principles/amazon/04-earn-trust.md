# Earn Trust

> Leaders listen attentively, speak candidly, and treat others respectfully. They are vocally self-critical, even when doing so is awkward or embarrassing.

## What the interviewer listens for
- You raised a problem you could have hidden.
- You were self-critical without being defensive.

## Mediconnect story — the leak and the template

- **Situation:** While writing these docs, the code review showed that `login` returned the user's bcrypt hash and refresh token to the browser, and that the public doctor search returned every doctor's hash. Separately, the doctor dashboard that looked finished was showing sample data.
- **Task:** Decide how to communicate this to anyone relying on the project [teammates, a mentor, reviewers].
- **Action:** Wrote it down plainly in the [Security audit](../../research/01-security-audit.md) and [Challenges](../../syllabus/05-challenges.md), with severity, impact and the exact fix. Stated that the doctor dashboard is a template with only sign-in wired, rather than letting a demo imply otherwise.
- **Result:** Clear expectations: no real patient data until the "must fix" items are done. The honest list also made the work easier to divide.

## Follow-ups
- *Was it uncomfortable?* — Yes; it was my code. Saying it first is better than someone else finding it.
- *What changed in how you work?* — Safe defaults first (`toJSON` transforms), and reviewing every public route with "what if a stranger calls this?"
