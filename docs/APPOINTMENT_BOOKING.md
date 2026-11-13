# Appointment booking

The end-to-end booking flow: how a doctor's weekly availability becomes slots, how a patient requests one, how the doctor answers, and the states an appointment moves through. The engineering deep-dive is in [Booking engine](booking-engine/README.md).

## 1. The doctor publishes availability

Stored on the doctor document:

```json title="Doctors.availability" principle="Weekly pattern, not concrete dates"
[
  { "day": "Monday",    "timeRanges": [{ "startTime": "09:00", "endTime": "13:00" }, { "startTime": "17:00", "endTime": "20:00" }], "slotInterval": 30 },
  { "day": "Wednesday", "timeRanges": [{ "startTime": "10:00", "endTime": "14:00" }], "slotInterval": 15 }
]
```

Routes: `POST`, `PUT`, `DELETE /api/doctor/dashboard/availability` (doctor only) and `GET /api/doctor/dashboard/:id/availability` (public).

## 2. The patient picks a date and sees slots

`DoctorsProfile.jsx` calls `GET /api/appointments/slots?doctorId=…&date=YYYY-MM-DD` whenever the date changes. The API:

1. Returns `[]` for a past date.
2. Finds the weekday's entry (`"Monday"`) in `availability`; none → `[]`.
3. Loads **accepted** appointments for that doctor and date into a map `startTime → userId`.
4. Expands each time range with `generateTimeSlots(start, end, interval)` → `["09:00", "09:30", …, "12:30"]`.
5. Marks each slot `available`, `booked`, or `mine` (booked by the caller, if a valid token was sent).

## 3. The patient requests a slot

`POST /api/appointments/request` with `{ doctorId, date, startTime, visitingFor }`. The API computes `endTime = startTime + slotInterval`, rejects past dates, days without availability, a slot already **accepted** for someone, and an identical **pending** request from the same patient. Otherwise it saves a `pending` appointment and pushes its id into both `Users.appointments` and `Doctors.appointments`.

## 4. The doctor responds

`PATCH /api/appointments/respond` with `{ appointmentId, status, reason }`. Only the appointment's own doctor may answer, and only while it is `pending`. `denied` stores the `reason`.

> The doctor app does not call this route yet; responding is API-only today.

## State machine

```mermaid
stateDiagram-v2
  [*] --> pending: patient requests
  pending --> accepted: doctor accepts
  pending --> denied: doctor denies (reason)
  accepted --> completed: visit happens (not automated yet)
  denied --> [*]
  completed --> [*]
```

`completed` is in the schema's enum, but nothing sets it. The story feature therefore treats "accepted and in the past" as a completed visit.

## 5. The patient tracks it

The dashboard's **Appointments** tab calls `GET /api/user/dashboard/appointments` and lists doctor name, date, `"10:00 - 10:30"`, reason for visit and status, newest first.

## Rules at a glance

| Rule | Where | Guaranteed? |
|---|---|---|
| No booking in the past | `requestAppointment`, `getAvailableSlots` | Yes (server date) |
| Slot must exist in availability | **Not checked**: any `startTime` is accepted if the day has availability | No |
| One accepted booking per slot | Code check before insert | No (race) |
| Many pending requests per slot | Allowed by design: the doctor chooses | — |
| Only the doctor answers | Ownership check | Yes |
| Answer only once | `status !== "pending"` check | Mostly (two simultaneous answers can both pass) |

## Improvements in priority order

1. Validate `startTime` against the generated slots.
2. Partial unique index on accepted `{doctor, date, startTime}`; accept via atomic `findOneAndUpdate({ _id, status: "pending" })`.
3. When one request is accepted, auto-deny the other pending requests for that slot.
4. Let the patient cancel; let the doctor mark `completed` (or a nightly job does it).
5. Wire the doctor app's "Recent appointments" to `GET /api/appointments/doctor` with Accept / Deny buttons.
