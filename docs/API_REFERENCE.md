# API reference

Every route the Mediconnect API serves today, taken from `server.js` and `routes/*.js`. Base URL in production: `https://backend-453n.onrender.com`. All bodies are JSON unless marked `multipart`.

**Auth column:** Public = no login · Token = needs `Authorization: Bearer <access token>` · Cookie = needs the `refreshToken` cookie.

## Auth — `/api/auth`

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/register/user` | Public | `fullname, email, phone, password, age, DOB, gender, location, govid?, medicalHistory?` | `201 { message }` | `500 { error }` (duplicate email, validation) |
| POST | `/register/doctor` | Public | `fullname, email, password, concent` | `201 { message }` | `500 { error }` |
| POST | `/login` | Public | `email, password, role` (`"doctor"` or anything else = patient) | `200 { token, user }` + sets `refreshToken` cookie | `404` not found, `400` invalid credentials |
| POST | `/refresh-token` | Cookie | — | `200 { token }` (1 h) | `401` no cookie, `403` invalid / rotated |

## Doctors — `/api/doctors`

| Method | Path | Auth | Query / params | Response |
|---|---|---|---|---|
| GET | `/doctors` | Public | `page=1, limit=15, search, city, specialization, language` | `{ doctors[], currentPage, totalPages, totalDoctors }` |
| GET | `/doctors/:id` | Public | — | Doctor document with `stories` populated |

## Appointments — `/api/appointments`

| Method | Path | Auth | Body / query | Response |
|---|---|---|---|---|
| GET | `/slots` | Public (token optional) | `doctorId, date=YYYY-MM-DD` | `{ slots: [{ startTime, interval, status: "available" \| "booked" \| "mine" }] }` |
| POST | `/request` | Token (patient) | `doctorId, date, startTime, visitingFor` | `201 { message, appointment }`; `400` past date / no availability / already booked / duplicate pending |
| PATCH | `/respond` | Token (doctor) | `appointmentId, status: "accepted" \| "denied", reason?` | `{ message, appointment }`; `403` not your appointment, `400` already processed |
| GET | `/user` | Token | — | Appointments of the caller, `doctor` populated (`fullname specialization`) |
| GET | `/doctor` | Token | — | Appointments of the calling doctor, `user` populated (`fullname email`) |

## Patient dashboard — `/api/user/dashboard`

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| GET | `/` | Token | — | `{ message: "Welcome to your dashboard, …" }` |
| GET | `/profile` | Token | — | `{ fullname, gender, phone, DOB: "dd/mm/yyyy", age }` |
| GET | `/appointments` | Token | — | `{ appointments: [{ doctorName, date, time, submissionDate, visitedFor, status }] }` newest first |
| GET | `/documents` | Token | — | `{ documents: [{ _id, file, author: { id, fullname } }] }` |
| GET | `/documents/:userId` | Token | — | That patient's documents the caller authored or has an `access` entry for |
| POST | `/documents/upload` | Token | `multipart` field `file` | `201 { message, document }` |
| PUT | `/documents/grant-access` | Token | `documentId, doctorId, accessExpiry?` | `{ message }` |

## Doctor dashboard — `/api/doctor/dashboard`

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| GET | `/profile` | Token | — | Doctor document |
| PUT | `/profile` | Token | Any doctor fields | Updated doctor (no allow-list: see [Security audit](research/01-security-audit.md)) |
| POST | `/availability` | Token | `{ availability: [{ day, timeRanges: [{ startTime, endTime }], slotInterval }] }` | `{ message, availability }` |
| PUT | `/availability` | Token | `{ availabilityId, updatedAvailability }` | `{ message, availability }` |
| DELETE | `/availability` | Token | `{ availabilityId }` | `{ message, availability }` |
| GET | `/:id/availability` | Public | — | `availability[]` of doctor `:id` |
| POST | `/upload-document/:userId` | Token | `multipart` field `file` | `201 { message, fileUrl }` |
| GET | `/shared-documents` | Token | — | `{ sharedDocuments }` (see the reference bug in [Challenges](syllabus/05-challenges.md)) |

## Stories — `/api/stories`

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/add` | Token | `doctorId, visitedFor, recommended (bool), story` | `201 { message, story }`; `400` no past accepted visit / already reviewed |
| GET | `/doctor/:doctorId` | Public | — | Stories newest first, `user.fullname` populated, plus `timeAgo` ("3 days ago") |

## Users — `/api/users`

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/users/:id` | Public | `{ name, DOB, age, gender, photo }` — used by the QR profile page |

## Error shapes

The API does not use one error format yet. Clients should accept all three:

```json
{ "message": "Time slot already booked." }
{ "error": "Server error" }
{ "message": "Server Error", "error": { } }
```

A shared error handler (`middleware/errorHandler.js` exists but is not mounted) would return one shape: `{ error: { code, message } }`.

## Example: book a slot

```bash title="curl" principle="Get slots, then request one"
curl "https://backend-453n.onrender.com/api/appointments/slots?doctorId=$DOC&date=2026-11-20" \
  -H "Authorization: Bearer $TOKEN"

curl -X POST https://backend-453n.onrender.com/api/appointments/request \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"doctorId":"'"$DOC"'","date":"2026-11-20","startTime":"10:30","visitingFor":"Consultation"}'
```
