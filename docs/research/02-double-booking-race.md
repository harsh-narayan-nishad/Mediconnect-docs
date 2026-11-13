# Double-booking: reproducing the race

**Question:** Can two patients really end up with the same slot, or is it a theoretical worry?

## Reasoning from the code

- `requestAppointment` checks *accepted* appointments, then inserts a *pending* one. Many pending requests for one slot are allowed by design.
- `respondToAppointment` (accept) checks only that this appointment is `pending` and belongs to the doctor. It does **not** check whether another appointment for the same slot is already accepted.
- So the race is not even needed: a doctor who accepts two requests for 10:30 (two clicks in an inbox) creates a double booking. With concurrency, two accepts in flight at once also both succeed.

## How to reproduce

```bash title="reproduce.sh" principle="Two pending requests, two accepts"
# patient A and patient B request the same slot
curl -sX POST $API/api/appointments/request -H "Authorization: Bearer $A" -H "Content-Type: application/json" \
  -d '{"doctorId":"'$DOC'","date":"2026-11-20","startTime":"10:30","visitingFor":"Checkup"}'
curl -sX POST $API/api/appointments/request -H "Authorization: Bearer $B" -H "Content-Type: application/json" \
  -d '{"doctorId":"'$DOC'","date":"2026-11-20","startTime":"10:30","visitingFor":"Fever"}'
# the doctor accepts both
curl -sX PATCH $API/api/appointments/respond -H "Authorization: Bearer $D" -H "Content-Type: application/json" -d '{"appointmentId":"'$ID_A'","status":"accepted"}'
curl -sX PATCH $API/api/appointments/respond -H "Authorization: Bearer $D" -H "Content-Type: application/json" -d '{"appointmentId":"'$ID_B'","status":"accepted"}'
# both return 200 "Appointment accepted"
```

Expected with today's code: both accepts succeed, and `GET /api/appointments/slots` shows 10:30 as booked once (the map keeps only the last user).

## What the fix must guarantee

1. The second accept fails with `409` whatever the timing.
2. Accepting one request auto-denies the others for that slot.
3. A double click on accept does not error the first time and is a no-op the second.

The implementation is in [Concurrency and double-booking](../booking-engine/03-concurrency-and-double-booking.md).

## Decision

Treat this as a **correctness bug, not a performance one**. Add the partial unique index and atomic accept before adding any other booking feature, and keep the parallel race test in CI permanently.
