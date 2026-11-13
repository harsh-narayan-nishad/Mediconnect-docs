# Security, reliability and the interview playbook

How the booking engine can be abused, how it fails, and how to talk about it in an interview.

## Threat model

| Threat | How | Today | Mitigation |
|---|---|---|---|
| Slot hoarding | A script requests every slot of a popular doctor | Unlimited pending requests per patient | Max N live requests per patient per doctor; rate limit `POST /request` |
| Spoofed doctor action | A patient calls `PATCH /respond` | Blocked: ownership check `appointment.doctor === req.user.id` | Keep; add `requireRole("doctor")` for clarity |
| Booking for someone else | Change `userId` in the body | Not possible: user id comes from the token | Keep |
| Enumerating schedules | `GET /slots` is public | Shows which slots are taken (not by whom) | Acceptable; rate-limit to stop scraping |
| Replay / double submit | Network retry or double click | Duplicate pending only if fields match exactly | Idempotency key + unique partial index |
| Denial of service | `slotInterval: 0` saved by a doctor | **Infinite loop** in `generateTimeSlots` freezes the whole API | Validate on save; guard in the loop |
| Data leak via populate | `GET /appointments/doctor` populates `user` with `fullname email` | Email visible to the doctor | Acceptable for care; never return more |

## Failure modes

| Failure | Effect | Handling |
|---|---|---|
| Mongo unavailable during booking | 500 to the patient | Client shows retry; idempotency key makes retry safe |
| Crash between insert and `$push` | Appointment missing from arrays | Remove arrays, or transaction |
| Doctor never answers | Request pending forever | Auto-expire pending requests after N hours or at slot start; notify patient |
| Clock skew between instances | "Past date" judged differently | Use DB time (`$$NOW`) or NTP; tolerate a few seconds |
| Cold start on Render | First slot fetch takes seconds | Loading state; always-on instance |
| Availability changed after booking | Accepted appointment now outside hours | Keep accepted appointments; warn the doctor; never silently delete |

## Observability

Log one structured line per transition: `{ event: "appointment.accepted", appointmentId, doctorId, date, startTime, latencyMs }`. Track: requests per minute, accept/deny ratio, time-to-answer, `409 SLOT_TAKEN` count (should be rare; a spike means a UI bug or abuse).

## Interview playbook

### 60-second pitch
"Mediconnect lets patients book doctors. Doctors set weekly hours; the engine expands them into slots for a date, patients request, doctors approve. The interesting part is correctness: the first version checked availability and then inserted, which races. The fix moves the invariant into MongoDB with a partial unique index on accepted `(doctor, date, startTime)` and makes every state change an atomic conditional update, so a double booking is impossible regardless of timing, and retries are idempotent."

### Likely questions and strong answers

| Question | Answer in one breath |
|---|---|
| Why not just check before inserting? | Between the check and the write another request can run; only an atomic operation or a constraint closes that window. |
| Why a partial index? | Many pending requests for one slot are allowed; only accepted ones must be unique. |
| Optimistic or pessimistic concurrency? | Optimistic: no locks held; conflicts detected at write (`E11000`) and reported as `409`. |
| What if you used SQL? | `UNIQUE (doctor_id, date, start_time) WHERE status = 'accepted'` in Postgres, or `SELECT … FOR UPDATE` on a slot row inside a transaction. |
| How do you stop a slot disappearing while the patient types? | A soft hold in Redis with a 5-minute TTL, shown to others as "held"; correctness still comes from the index. |
| How do you test it? | Fire 50 parallel accepts against a real Mongo replica set and assert exactly one succeeds; run it in CI. |
| How would it scale to a national platform? | Shard appointments by doctor; cache slot lists per (doctor, date) in Redis and invalidate on change; the unique index works per shard because the shard key prefix is `doctor`. |
| Time zones? | Store `startsAt` as UTC instants, keep the doctor's zone, generate slots in that zone, render in the viewer's zone. |

### STAR story: the double-booking fix
- **Situation:** Reviewing the booking flow [before a demo / during a code review].
- **Task:** Make sure a slot can never be confirmed twice.
- **Action:** Traced the race (check-then-insert across `await`s); showed accept had no slot check at all; designed a partial unique index, atomic transitions, auto-deny of sibling requests and a parallel race test.
- **Result (target):** The race test passes 50/50 runs and a whole class of bugs becomes impossible rather than unlikely. [Quote your real numbers once implemented.]
