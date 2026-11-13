# Concurrency and double-booking

The most important correctness problem in Mediconnect: two patients can end up with the same slot. This page shows the race precisely, compares three fixes, and gives the implementation.

## The race

`requestAppointment` (and, conceptually, accepting a request) is a **check-then-act** sequence across `await`s:

```mermaid
sequenceDiagram
  participant A as Patient A
  participant DB as MongoDB
  participant B as Patient B
  A->>DB: t1 find accepted for (doc, 20 Nov)
  DB-->>A: [] slot looks free
  B->>DB: t2 find accepted for (doc, 20 Nov)
  DB-->>B: [] slot looks free
  A->>DB: t3 10:30 not booked, insert
  B->>DB: t4 10:30 not booked, insert
  Note over A,B: Both inserts succeed
```

Both inserts succeed. Today they are both `pending`, so the doctor sees two requests — acceptable by design. The real damage is at **accept**: `respondToAppointment` never checks whether another appointment for that slot is already accepted. Accepting both A and B is one click each.

```js title="controllers/appointmentsController.js — respondToAppointment (condensed)" principle="No slot check at accept time"
if (appointment.status !== 'pending') return res.status(400)...;
if (status === 'accepted') {
  appointment.status = 'accepted';
  // tries to mark availability.$.booked, but the schema has no availability.startTime → matches nothing
  await Doctor.updateOne({ _id: doctorId, 'availability.startTime': appointment.startTime, ... }, { $set: { 'availability.$.booked': true } });
}
await appointment.save();
```

## Three fixes compared

| Approach | How | Pros | Cons |
|---|---|---|---|
| **A. Unique index on accepted slots** | Partial unique index `{doctor, date, startTime}` where `status: "accepted"`; accept with `updateOne({ _id, status: "pending" }, { status: "accepted" })` | Database-enforced; one round trip; no extra infra | Error handling for `E11000`; needs instants or consistent strings |
| B. Slot documents + atomic claim | A `Slots` collection, one document per (doctor, startsAt); claim with `findOneAndUpdate({ _id, holder: null }, { holder: apptId })` | Explicit, can model holds and capacity > 1 | Must pre-create or lazily upsert slots; another collection to keep in sync |
| C. Distributed lock (Redis `SET NX PX`) | Lock key `slot:doc:startsAt` around check + insert | Works across any store | Locks expire; still need a DB guarantee for safety; new infra |

**Chosen: A**, with B's "short hold" idea added later via Redis only for UX (to stop a slot vanishing while the patient fills in the form), never for correctness.

## Implementation

```js title="models/Appointments.js (add)" principle="Let the database refuse the second booking"
appointmentSchema.index(
  { doctor: 1, date: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: "accepted" } }
);
```

```js title="controllers/appointmentsController.js — accept (proposed)" principle="Atomic transition + unique index = no double booking"
export async function acceptAppointment(req, res) {
  try {
    const appt = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user.id, status: "pending" }, // guard: mine and still pending
      { $set: { status: "accepted" } },
      { new: true }
    );
    if (!appt) return res.status(409).json({ error: { code: "NOT_PENDING", message: "Already handled." } });

    // other requests for the same slot can no longer be accepted: deny them now
    await Appointment.updateMany(
      { doctor: appt.doctor, date: appt.date, startTime: appt.startTime, status: "pending", _id: { $ne: appt._id } },
      { $set: { status: "denied", reason: "Slot was given to another patient." } }
    );
    return res.json(appt);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: { code: "SLOT_TAKEN", message: "This slot is already booked." } });
    throw e;
  }
}
```

Why it is correct: the unique index makes "two accepted appointments for one slot" an **impossible state**. Whatever the timing, the second `findOneAndUpdate` that would create it fails with `E11000` and the caller gets `409`. The `status: "pending"` guard makes the transition idempotent: a double click accepts once and answers `409` the second time.

## Requests: validation and idempotency

- Validate `startTime` against `slotsFor(date, availability, zone, now)` before inserting.
- Accept an `Idempotency-Key` header on `POST /appointments`; store it on the appointment with a unique index `{ user: 1, idempotencyKey: 1 }`. A retry returns the first result instead of creating a second request.
- Replace the duplicate-pending check with a unique partial index `{ user, doctor, date, startTime }` where `status: "pending"`.

## The duplicate arrays

Booking also does `$push` into `Users.appointments` and `Doctors.appointments`. If the process dies between writes, those arrays miss an id. Either wrap all three in `session.withTransaction()` or, better, delete the arrays and query `Appointment.find({ user })` / `({ doctor })` with indexes.

## Proving it

```js title="test/booking.race.test.js (proposed)" principle="Fire concurrently, assert exactly one winner"
const results = await Promise.allSettled(pendingIds.map(id => accept(doctorToken, id)));
const ok = results.filter(r => r.status === "fulfilled" && r.value.status === 200);
expect(ok).toHaveLength(1);
expect(await Appointment.countDocuments({ doctor, date, startTime, status: "accepted" })).toBe(1);
```

Run it against a real MongoDB (e.g. `mongodb-memory-server` with a replica set) with 20–50 parallel calls; without the index the test fails intermittently, with it the test passes every time.
