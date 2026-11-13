# 07 · Project walkthrough and behavioural

How to present Mediconnect in an interview: the 2-minute pitch, the deep-dive questions you will get, and the behavioural stories.

## 2-minute pitch

"Mediconnect is a healthcare platform with a patient app, a doctor app and a shared Express + MongoDB API. Patients search doctors by specialization, city and language, see free slots generated from each doctor's weekly hours, request an appointment, keep their medical records on Cloudinary, share their profile by QR code, and join a video consultation through ZEGOCLOUD. Doctors sign in to a dashboard.

The part I find most interesting is correctness and privacy. Reviewing the code, I found that booking used check-then-insert and accepting never checked the slot, so double booking was possible; the fix is a partial unique index and atomic state transitions. I also found that public endpoints returned password hashes and that the video secret was in the client bundle, and wrote up an audit with fixes in priority order. If I continued, I'd ship those fixes, make records private with signed, expiring URLs, and wire the doctor dashboard to real appointments."

Adapt the last paragraph to what you have actually implemented by then.

## Deep-dive questions to expect

| Question | Where your answer is |
|---|---|
| Walk me through booking end to end | [Appointment booking](../APPOINTMENT_BOOKING.md) |
| How do slots get generated? Time zones? | [Slot generation](../booking-engine/02-slot-generation.md) |
| How do you prevent double booking? | [Concurrency and double-booking](../booking-engine/03-concurrency-and-double-booking.md) |
| How does login stay alive? | [Authentication & sessions](../AUTH_AND_SESSIONS.md) |
| Who can see a patient's records? | [Medical records & QR](../MEDICAL_RECORDS_AND_QR.md) |
| Why MongoDB? What indexes? | [Data model and database](../architecture/04-data-model-and-database.md) |
| What would break at 10× / 1000×? | [Scaling to millions](../architecture/05-scaling-to-millions.md) |
| What would you do differently? | [Insights](../syllabus/08-insights.md) |

## "What are the weaknesses of your project?"

Have three ready, each with the fix:

1. **Booking race** → database constraint + atomic transitions.
2. **Leaking secrets** (hashes in responses, video secret in bundle) → `toJSON` transforms, server-minted tokens.
3. **Doctor app is mostly a template** → wire `GET /api/appointments/doctor` and accept/deny.

## Behavioural stories (STAR)

Prepared in [Leadership principles](../leadership-principles/README.md):

| Prompt | Story |
|---|---|
| Tell me about a bug you tracked down | [Dive Deep: story submit fails](../leadership-principles/amazon/03-dive-deep.md) |
| A time you raised an uncomfortable issue | [Earn Trust: the leak and the template](../leadership-principles/amazon/04-earn-trust.md) |
| A time you moved fast | [Bias for Action: video consultations](../leadership-principles/amazon/06-bias-for-action.md) |
| A time you raised the bar | [Insist on the Highest Standards: invariant in the DB](../leadership-principles/amazon/05-insist-on-the-highest-standards.md) |
| A time you thought about the user | [Customer Obsession: expiring record access](../leadership-principles/amazon/01-customer-obsession.md) |

## Delivery tips

- Draw the system first (three boxes and the API), then talk.
- Use exact names: `requestAppointment`, `authFetch`, `generateTimeSlots`. Precision signals ownership.
- Quote numbers only if they are real: slot count per range, file sizes, measured latencies.
- When you don't know, say what you would measure and how.
