# Requirements and model

What the booking engine must do, the data it works on, and the state machine every appointment follows.

## Functional requirements

1. A doctor defines availability per weekday: one or more time ranges and a slot length.
2. For any future date, a patient sees every slot of that day marked available, booked or mine.
3. A patient requests a slot with a reason for the visit.
4. The doctor accepts or denies (with a reason); the patient sees the result.
5. Later: either side cancels; the doctor marks the visit completed or no-show.

## Invariants (must always hold)

| # | Invariant | Today |
|---|---|---|
| I1 | At most one **accepted** appointment per (doctor, date, startTime) | Code check — can break under concurrency |
| I2 | An appointment's `startTime` is one of the generated slots | Not checked |
| I3 | Nothing is booked in the past | Checked (server date) |
| I4 | Only the appointment's doctor changes its status | Checked |
| I5 | Status only moves along allowed transitions | Partly (`pending` check; two concurrent answers can both pass) |
| I6 | A patient has at most one live request per slot | Checked only for an exact `{date, startTime, endTime, pending}` match |

## Non-functional requirements

- **Read latency:** slot list < 200 ms p95 (it is fetched on every date click).
- **Correctness under concurrency:** I1 holds with any number of simultaneous requests.
- **Idempotency:** a retried request (flaky mobile network) never creates a second appointment.
- **Time-zone correctness:** a slot means the same instant to the doctor, the patient and the server.

## Data model

```js title="models/Appointments.js" principle="One document per request; status is the state machine"
{
  user:        ObjectId /* Users */,  doctor: ObjectId /* Doctors */,
  visitingFor: String,
  date:        Date,          // UTC midnight of the chosen day
  startTime:   "HH:MM",       // e.g. "10:30"
  endTime:     "HH:MM",       // startTime + slotInterval
  status:      "pending" | "accepted" | "denied" | "completed",
  reason:      String,        // why it was denied
  createdAt, updatedAt        // timestamps: true
}
```

```js title="models/Doctors.js (availability)"
availability: [{
  day: "Monday",
  timeRanges: [{ startTime: "09:00", endTime: "13:00" }],
  slotInterval: 30            // minutes
}]
```

## State machine

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> accepted: doctor accepts (slot free)
  pending --> denied: doctor denies / another request accepted
  pending --> cancelled: patient cancels
  accepted --> cancelled: either side cancels (before start)
  accepted --> completed: visit done
  accepted --> no_show: patient absent
  denied --> [*]
  cancelled --> [*]
  completed --> [*]
  no_show --> [*]
```

Today only `pending → accepted | denied` exists. `cancelled` and `no_show` are proposed; `completed` is in the enum but never set.

### Transition table (proposed)

| From | Event | To | Who | Guard |
|---|---|---|---|---|
| pending | accept | accepted | doctor | no other accepted appointment holds the slot |
| pending | deny | denied | doctor | — |
| pending | cancel | cancelled | patient | — |
| accepted | cancel | cancelled | patient or doctor | now < start − 2 h (policy) |
| accepted | complete | completed | doctor or job | now > end |
| accepted | no-show | no_show | doctor | now > start + 15 min |

Each transition is one atomic `findOneAndUpdate({ _id, status: from }, { $set: { status: to } })`. If it returns `null`, someone else moved the appointment first: answer `409 Conflict`.
