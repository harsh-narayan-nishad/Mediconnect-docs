# Production checklist

What must be true before Mediconnect handles real patients. Grouped by risk; each line names the file to change.

## Must fix (security and privacy)

| # | Item | Where |
|---|---|---|
| 1 | Never send `password` or `refreshToken` in any response (`toJSON` transform on Users and Doctors) | `models/Users.js`, `models/Doctors.js` |
| 2 | Public doctor routes return only public fields | `controllers/doctorDashboardController.js` (`getDoctors`, `getDoctorById`) |
| 3 | Rotate the ZEGOCLOUD secret; mint video tokens on the server | `src/components/VideoConfrence.jsx`, new API route |
| 4 | Access tokens ≤ 15 minutes; add `POST /api/auth/logout` | `controllers/authController.js` |
| 5 | Cookie `secure` / `sameSite` from `NODE_ENV`, not from `ALLOWED_ORIGINS` | `controllers/authController.js` |
| 6 | Rate-limit `/api/auth/*` | `server.js` |
| 7 | Allow-list editable fields in `updateDoctorProfile` | `controllers/doctorDashboardController.js` |
| 8 | Private Cloudinary delivery + signed URLs after an `access` check | upload controllers |
| 9 | Enforce `accessExpiry`; default `null` | `models/Users.js`, document readers |
| 10 | QR carries a signed, expiring token; profile route requires a doctor | `QrCodeGenerator.jsx`, `routes/userRoutes.js` |
| 11 | Upload limits (10 MB, MIME allow-list) | `middleware/uploadMiddleware.js` |
| 12 | Escape user input before `$regex` | `getDoctors` |
| 13 | Verify doctors (registration number + manual approval) before listing | `registerDoctor`, admin flow |

## Must fix (correctness)

| # | Item | Where |
|---|---|---|
| 14 | Unique index for accepted `{doctor, date, startTime}`; atomic accept | `models/Appointments.js`, `respondToAppointment` |
| 15 | Validate `startTime` is a generated slot | `requestAppointment` |
| 16 | Compute "now" per request in stories | `controllers/storyController.js` |
| 17 | Fix `RequestingFor` → `visitedFor` | `DoctorsProfile.jsx` |
| 18 | Unique index `{ user, doctor }` on stories | `models/Stories.js` |
| 19 | One `VITE_API_URL`; all calls through `authFetch` | patient app |
| 20 | Search `degrees`, not `doctorate` | `getDoctors` |

## Should have (operations)

- Mount the error handler; one error shape `{ error: { code, message } }`.
- `helmet`, `compression`, `process.env.PORT`, graceful `SIGTERM` shutdown.
- Indexes listed in [DBMS · Express backend](syllabus/04-core-cse/dbms/02-express-backend.md).
- Structured logs (request id, user id, route, latency) and uptime alerts.
- Daily Atlas backups with a tested restore.
- An always-on instance (or keep-warm ping in clinic hours).

## First automated tests

1. Booking race: fire 20 parallel `accept` calls for the same slot → exactly one succeeds.
2. Auth: login response contains no `password`; expired token → 401 → refresh → retry succeeds.
3. Access: a doctor without a grant gets no documents; an expired grant gets none.
4. Stories: no story without a past accepted visit; second story → 409.
5. Slots: weekday and past-date rules in UTC and Asia/Kolkata.
