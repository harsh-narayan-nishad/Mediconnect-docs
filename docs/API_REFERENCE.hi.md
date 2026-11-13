# API reference

Mediconnect API आज जो भी route serve करती है, `server.js` और `routes/*.js` से लिया गया। Production में base URL: `https://backend-453n.onrender.com`। `multipart` लिखे होने के अलावा सभी bodies JSON हैं।

**Auth column:** Public = login नहीं चाहिए · Token = `Authorization: Bearer <access token>` चाहिए · Cookie = `refreshToken` cookie चाहिए।

## Auth — `/api/auth`

| Method | Path | Auth | Body | सफलता | Errors |
|---|---|---|---|---|---|
| POST | `/register/user` | Public | `fullname, email, phone, password, age, DOB, gender, location, govid?, medicalHistory?` | `201 { message }` | `500 { error }` (duplicate email, validation) |
| POST | `/register/doctor` | Public | `fullname, email, password, concent` | `201 { message }` | `500 { error }` |
| POST | `/login` | Public | `email, password, role` (`"doctor"` या कुछ और = patient) | `200 { token, user }` + `refreshToken` cookie set करता है | `404` नहीं मिला, `400` गलत credentials |
| POST | `/refresh-token` | Cookie | — | `200 { token }` (1 h) | `401` cookie नहीं, `403` invalid / बदल चुकी |

## Doctors — `/api/doctors`

| Method | Path | Auth | Query / params | Response |
|---|---|---|---|---|
| GET | `/doctors` | Public | `page=1, limit=15, search, city, specialization, language` | `{ doctors[], currentPage, totalPages, totalDoctors }` |
| GET | `/doctors/:id` | Public | — | `stories` populated के साथ doctor document |

## Appointments — `/api/appointments`

| Method | Path | Auth | Body / query | Response |
|---|---|---|---|---|
| GET | `/slots` | Public (token optional) | `doctorId, date=YYYY-MM-DD` | `{ slots: [{ startTime, interval, status: "available" \| "booked" \| "mine" }] }` |
| POST | `/request` | Token (patient) | `doctorId, date, startTime, visitingFor` | `201 { message, appointment }`; `400` पिछली तारीख़ / availability नहीं / पहले से booked / duplicate pending |
| PATCH | `/respond` | Token (doctor) | `appointmentId, status: "accepted" \| "denied", reason?` | `{ message, appointment }`; `403` आपका appointment नहीं, `400` पहले ही processed |
| GET | `/user` | Token | — | Caller के appointments, `doctor` populated (`fullname specialization`) |
| GET | `/doctor` | Token | — | Calling doctor के appointments, `user` populated (`fullname email`) |

## Patient dashboard — `/api/user/dashboard`

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| GET | `/` | Token | — | `{ message: "Welcome to your dashboard, …" }` |
| GET | `/profile` | Token | — | `{ fullname, gender, phone, DOB: "dd/mm/yyyy", age }` |
| GET | `/appointments` | Token | — | `{ appointments: [{ doctorName, date, time, submissionDate, visitedFor, status }] }` नए पहले |
| GET | `/documents` | Token | — | `{ documents: [{ _id, file, author: { id, fullname } }] }` |
| GET | `/documents/:userId` | Token | — | उस patient के वे documents जिनका caller author है या जिन पर उसकी `access` entry है |
| POST | `/documents/upload` | Token | `multipart` field `file` | `201 { message, document }` |
| PUT | `/documents/grant-access` | Token | `documentId, doctorId, accessExpiry?` | `{ message }` |

## Doctor dashboard — `/api/doctor/dashboard`

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| GET | `/profile` | Token | — | Doctor document |
| PUT | `/profile` | Token | कोई भी doctor fields | Updated doctor (allow-list नहीं: देखें [Security audit](research/01-security-audit.md)) |
| POST | `/availability` | Token | `{ availability: [{ day, timeRanges: [{ startTime, endTime }], slotInterval }] }` | `{ message, availability }` |
| PUT | `/availability` | Token | `{ availabilityId, updatedAvailability }` | `{ message, availability }` |
| DELETE | `/availability` | Token | `{ availabilityId }` | `{ message, availability }` |
| GET | `/:id/availability` | Public | — | doctor `:id` की `availability[]` |
| POST | `/upload-document/:userId` | Token | `multipart` field `file` | `201 { message, fileUrl }` |
| GET | `/shared-documents` | Token | — | `{ sharedDocuments }` ([Challenges](syllabus/05-challenges.md) में reference bug देखें) |

## Stories — `/api/stories`

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| POST | `/add` | Token | `doctorId, visitedFor, recommended (bool), story` | `201 { message, story }`; `400` कोई पिछली accepted visit नहीं / पहले से review किया |
| GET | `/doctor/:doctorId` | Public | — | Stories नए पहले, `user.fullname` populated, साथ में `timeAgo` ("3 days ago") |

## Users — `/api/users`

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/users/:id` | Public | `{ name, DOB, age, gender, photo }` — QR profile page इसे इस्तेमाल करता है |

## Error shapes

API अभी एक error format इस्तेमाल नहीं करती। Clients को तीनों स्वीकार करने चाहिए:

```json
{ "message": "Time slot already booked." }
{ "error": "Server error" }
{ "message": "Server Error", "error": { } }
```

एक shared error handler (`middleware/errorHandler.js` मौजूद है पर mounted नहीं) एक ही shape लौटाता: `{ error: { code, message } }`।

## उदाहरण: slot book करना

```bash title="curl" principle="Get slots, then request one"
curl "https://backend-453n.onrender.com/api/appointments/slots?doctorId=$DOC&date=2026-11-20" \
  -H "Authorization: Bearer $TOKEN"

curl -X POST https://backend-453n.onrender.com/api/appointments/request \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"doctorId":"'"$DOC"'","date":"2026-11-20","startTime":"10:30","visitingFor":"Consultation"}'
```
