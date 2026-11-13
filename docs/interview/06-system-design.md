# 06 · System design

How to answer "Design a doctor appointment booking system" in 45 minutes, using Mediconnect as the running example and the full case study as the reference answer.

## The 45-minute plan

| Minutes | Step | What to say |
|---|---|---|
| 0–5 | Clarify | Users (patients, doctors, admins), core flows (search, slots, book, cancel, remind), scale, the one hard rule: no double booking |
| 5–10 | Estimate | ~20 searches per booking; bookings are few but critical; files dominate storage |
| 10–15 | API + data model | Endpoints for search, slots, book (idempotent), state changes; appointments with a unique constraint |
| 15–25 | High-level design | Apps → gateway → search / profile / booking services → DB, search index, Redis, queue, notifier |
| 25–40 | Deep dives | Booking correctness; slot generation and time zones; search ranking; notifications |
| 40–45 | Bottlenecks, trade-offs, evolution | Hot doctors, cache invalidation, multi-region, buy vs build for video |

Reference answer: [Case study: design a doctor appointment platform](../system-design/doctor-appointment-platform.md).

## Deep-dive cheat sheet

**Booking correctness**
- Invariant: one confirmed appointment per (doctor, startsAt).
- Enforce in the DB: partial unique index / `UNIQUE … WHERE status='confirmed'`.
- Atomic transitions: `UPDATE … WHERE id = ? AND status = 'pending'`.
- Idempotency keys for retries; optional Redis holds for UX.

**Slots**
- Derived from weekly rules + exceptions; cached per (doctor, date); invalidated by booking events.
- Generated in the doctor's time zone; stored as UTC instants.

**Search**
- Search engine with filters + text + geo; rank by relevance, distance, rating, next availability.
- Re-index on profile and booking events.

**Notifications**
- Event bus → notifier; reminders scheduled at T−24 h, T−1 h; idempotent sends (dedupe key).

**Privacy**
- Records in private storage; signed URLs; per-doctor grants with expiry; audit log; consent ledger.

## Follow-ups interviewers like

| Follow-up | Strong answer |
|---|---|
| A celebrity doctor opens 50 slots and 100 k people try at 9:00 | Waiting room / queue in front of booking; holds limited per user; the DB constraint still guarantees correctness |
| The doctor changes availability after bookings exist | Accepted appointments stay; affected patients notified; availability changes never delete bookings |
| How do you test it? | Parallel booking test asserting one winner; property tests for slot generation across time zones and DST |
| What if the notification service is down? | Events stay in the queue; retry with backoff; the booking itself is already committed |
| SQL or NoSQL? | Either works; the requirement is a uniqueness constraint and atomic conditional updates. Postgres makes it a one-line constraint; MongoDB a partial unique index |

## Use your project

End the design by contrasting with Mediconnect: "In my project the first version checked then inserted; here is the race and here is how the design above removes it." That turns a textbook answer into evidence.
