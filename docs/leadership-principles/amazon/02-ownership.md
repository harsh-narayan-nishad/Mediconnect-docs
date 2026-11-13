# Ownership

> Leaders are owners. They think long term and don't sacrifice long-term value for short-term results. They never say "that's not my job."

## What the interviewer listens for
- You took responsibility beyond your assigned piece.
- You thought about what happens after launch: operations, failures, maintenance.

## Mediconnect story — owning the whole booking flow

- **Situation:** The booking feature "worked": a patient could request a slot and see it on the dashboard. The doctor side, the edge cases and the operations were nobody's explicit task.
- **Task:** Make booking trustworthy end to end, not just demo-able.
- **Action:** Walked the flow as each actor. Found that the doctor app had no screen to accept or deny, that accepting never checked for an existing accepted booking, that `slotInterval: 0` would hang the server, and that the free host's cold start made the first slot fetch take seconds. Wrote the [booking engine](../../booking-engine/README.md) design: state machine, unique index, validation on save, loading states, and a race test.
- **Result:** A clear, prioritised plan where there had been a "done" checkbox; the most severe item (double-booking) has a concrete, tested fix.

## Follow-ups
- *What did you sacrifice short term?* — New features waited until booking was correct.
- *How do you make sure it stays fixed?* — The invariant is in the database, and a race test runs in CI.
