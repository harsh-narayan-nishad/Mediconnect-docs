# Security audit

**Question:** If Mediconnect went live with real patients tomorrow, what could go wrong?

**Method:** Read every route, controller, middleware and model in the API, and every network call and storage use in both frontends. Each finding names the file, the impact and the fix. Severity uses impact on patients: Critical (data of many users exposed), High (one user's sensitive data or service abuse), Medium, Low.

## Findings

| # | Severity | Finding | Where | Fix |
|---|---|---|---|---|
| 1 | Critical | Public doctor endpoints return full documents, including **bcrypt password hashes** and **refresh tokens** | `getDoctors`, `getDoctorById` (`doctorDashboardController.js`) | `.select()` public fields; `toJSON` transform removing secrets |
| 2 | Critical | **ZEGOCLOUD server secret** hard-coded in the client bundle | `VideoConfrence.jsx` | Rotate now; mint tokens on the server |
| 3 | High | Login returns the whole user, including hash and refresh token; stored in `localStorage` | `login` (`authController.js`), `Login.jsx`, `SignInForm.tsx` | `toJSON` transform; store only `{ _id, fullname, role }` |
| 4 | High | Medical files are public, permanent Cloudinary URLs | upload controllers | Authenticated delivery + signed, expiring URLs |
| 5 | High | `accessExpiry` never enforced; default casts to 1970 | `Users.js`, `getUserDocuments` | Filter by expiry on read; default `null` |
| 6 | High | Any logged-in doctor can upload into any patient's file | `uploadDocumentAsDoctor` | Require an accepted appointment between them |
| 7 | High | Mass assignment: doctor can set any field (ratings, email, password hash) | `updateDoctorProfile` | Allow-list fields |
| 8 | High | No rate limiting on login | `server.js` | `express-rate-limit`, lockout |
| 9 | Medium | Public user profile by id (name, DOB, gender, photo); QR encodes raw id | `getUserById`, `QrCodeGenerator.jsx` | Signed share tokens; require a doctor login |
| 10 | Medium | Access token lives 30 days | `generateAccessToken` | 15 minutes |
| 11 | Medium | No logout on the server; refresh token stays valid | — | `POST /auth/logout` clears cookie and DB field |
| 12 | Medium | Unescaped user input in `$regex` (ReDoS, errors) | `getDoctors` | Escape or use a text/search index |
| 13 | Medium | No upload size/type limits on the patient route | `uploadMiddleware.js` | `limits.fileSize`, MIME allow-list |
| 14 | Medium | `slotInterval: 0` causes an infinite loop (DoS by a doctor account) | `slotGenerator.js` | Validate on save |
| 15 | Medium | Doctors self-register without verification | `registerDoctor` | Registration number + manual approval |
| 16 | Low | Cookie `Secure`/`SameSite` tied to an exact `ALLOWED_ORIGINS` string | `login` | Use `NODE_ENV` |
| 17 | Low | No security headers (`helmet`), no compression | `server.js` | Add both |
| 18 | Low | Error responses sometimes include the raw error object | `respondToAppointment`, others | One error handler, no internals |

## What is already good

- Passwords are hashed with bcrypt (cost 10), never stored in plain text.
- CORS is an allow-list, not `*`, and credentials are only sent to listed origins.
- The refresh token is HttpOnly and compared with the value stored for the user, so old tokens are rejected.
- Booking takes the user id from the token, not the request body.
- Responding to an appointment checks that the caller is that appointment's doctor.

## Decision

1. **Before any real data:** fix 1–8 (Critical and High). They are small changes: two transforms, a few `select`s, a rate limiter, an allow-list, signed URLs and a server token route.
2. Rotate the ZEGOCLOUD secret immediately, independent of the rest.
3. Track 9–18 in the [production checklist](../PRODUCTION_CHECKLIST.md).
4. Re-run this audit after each phase; add the first automated tests listed there so regressions are caught.
