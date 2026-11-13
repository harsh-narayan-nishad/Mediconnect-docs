# Challenges

The hard problems met while building Mediconnect, what each one looks like in the code today, and the fix. Ordered by impact on patients.

## 1. Two patients, one slot

**What happens.** `requestAppointment` reads the doctor's accepted appointments, checks that the start time is free, then inserts. Two requests that arrive together both pass the check. Pending requests are not counted at all, so ten patients can request the same 10:00 slot.

**Fix.** Let the database decide: a partial unique index on `{ doctor, date, startTime }` for accepted appointments, and accept with an atomic update that fails if another booking already holds the slot. Full write-up: [Concurrency and double-booking](../booking-engine/03-concurrency-and-double-booking.md).

## 2. Secrets and hashes leaving the server

**What happens.**
- `login` responds with the whole user document: the bcrypt `password` hash and the `refreshToken` reach the browser and are saved in `localStorage`.
- `GET /api/doctors/doctors` and `/doctors/:id` return full doctor documents, so every doctor's password hash is public.
- The ZEGOCLOUD `serverSecret` is hard-coded in `VideoConfrence.jsx` and ships in the JavaScript bundle.

**Fix.** A `toJSON` transform on both schemas that deletes `password` and `refreshToken`; `.select()` on public queries; mint video tokens on the server. See [Security audit](../research/01-security-audit.md).

## 3. Time is harder than it looks

**What happens.**
- Slots are `"HH:MM"` strings and the weekday comes from `new Date(date).toLocaleString("en-US", { weekday: "long" })` on the server. On Render (UTC) that is right for a `YYYY-MM-DD` date; on a server west of UTC the weekday shifts back by one.
- `storyController.js` computes `now`, `todayDateOnly` and `currentTime` once, when the module loads. Days later, "has the visit already happened?" is still answered with the deploy time.

**Fix.** Store a doctor's time zone, build slot instants with it, and compute "now" inside the request handler.

## 4. Access control on medical records

**What happens.** The schema stores `access[{ doctor, accessExpiry }]` per document, but no read checks the expiry. The default `accessExpiry: 10` casts to 1 January 1970. `grantAccessToDoctor` pushes a *document* id into `doctor.sharedDocuments`, which references *Users*, so "documents shared with me" never resolves.

**Fix.** Check `accessExpiry > now` in every read, store the patient id in `sharedDocuments`, and log each access.

## 5. The QR code opens a public page

**What happens.** The QR encodes `https://medconnect-user.netlify.app/#/User-page/<userId>`. That page calls `GET /api/users/users/:id`, which needs no login and returns name, date of birth, gender and photo for any id.

**Fix.** Encode a short-lived, signed share token instead of the raw id, and require a doctor login to see documents.

## 6. Inconsistent API base URLs

**What happens.** `authFetch` has one `BASE_URL`, but most components call `https://backend-453n.onrender.com` directly, and `SignUp.jsx` posts to a different host, `med-connect-backend.onrender.com`.

**Fix.** One `VITE_API_URL` environment variable and every call through `authFetch`.

## 7. Small bugs with big symptoms

| Symptom | Cause |
|---|---|
| "Something went wrong" on every story submit | `handleSubmitStory` sends `visitedFor: RequestingFor`, an undefined variable |
| Accepting an appointment never marks availability as booked | The update targets `availability.startTime`, a field the schema no longer has (it moved to `timeRanges`) |
| Search for a degree finds nothing | The query searches `doctorate`, renamed to `degrees` |
| Free-tier API takes seconds to answer the first call | Render sleeps idle services |

## 8. Doctor app is mostly a template

Only sign in and sign up call the API. The dashboard's metrics, chart, demographics and "Recent appointments" are static sample data, and the doctor cannot yet accept or deny requests from the UI even though `PATCH /api/appointments/respond` exists.
