# Insist on the Highest Standards

> Leaders have relentlessly high standards. They ensure that defects do not get sent down the line and that problems are fixed so they stay fixed.

## What the interviewer listens for
- You fixed a class of problems, not one instance.
- Your standard is measurable (a test, a constraint, a metric).

## Mediconnect story — moving the invariant into the database

- **Situation:** Booking tried to prevent double-booking with a check in code before inserting, and accepting a request did not check the slot at all. Clicking through by hand never shows the problem.
- **Task:** Make "one patient per slot" true under any timing, not just when testers click one at a time.
- **Action:** Showed the race on paper (two requests interleaving across `await`s) and designed a test that fires 50 parallel accepts for one slot. Rejected adding more checks or a lock with a timeout, because both still rely on timing. Added a partial unique index on accepted `(doctor, date, startTime)`, made accept an atomic `findOneAndUpdate({ status: "pending" })`, mapped `E11000` to `409 SLOT_TAKEN`, and auto-denied the sibling requests. Details: [Concurrency and double-booking](../../booking-engine/03-concurrency-and-double-booking.md).
- **Result (target):** The race test passes every run, and the manual check can be deleted because the database refuses the bad state. [Replace with your measured result once implemented.]

## Follow-ups
- *Isn't that over-engineering for a small app?* — It is one index and one query; the cost of being wrong is two patients at one appointment.
- *Where else did you apply the same standard?* — One story per patient per doctor; one pending request per slot per patient.
