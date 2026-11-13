# Authentication & sessions

How patients and doctors sign up, log in, stay logged in and get logged out, across the patient app, the doctor app and the API.

## Accounts

| | Patient | Doctor |
|---|---|---|
| Collection | `Users` | `Doctors` |
| Sign-up route | `POST /api/auth/register/user` | `POST /api/auth/register/doctor` |
| Required at sign-up | name, email, phone, password, age, DOB, gender, location | name, email, password, consent |
| Profile completed later | photo, documents | specialization, degrees, city, fee, languages, availability (`PUT /api/doctor/dashboard/profile`) |

Passwords are hashed with **bcrypt, cost 10** before saving. Email is unique per collection, so the same email can exist once as a patient and once as a doctor.

## Login and tokens

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant DB as MongoDB
  B->>A: POST /api/auth/login {email, password, role}
  A->>DB: findOne({email}) in Users or Doctors (by role)
  A->>A: bcrypt.compare(password, hash)
  A->>A: sign access JWT {id, role} (JWT_SECRET, 30 d)
  A->>A: sign refresh JWT {id, role} (REFRESH_TOKEN_SECRET, 30 d)
  A->>DB: user.refreshToken = refresh, save()
  A-->>B: 200 {token, user} + Set-Cookie refreshToken (HttpOnly, 7 d)
  B->>B: localStorage.token = token, localStorage.user = user
```

| Token | Where it lives | Lifetime | Signed with |
|---|---|---|---|
| Access token (login) | `localStorage.token`, sent as `Bearer` | **30 days** (code comment says "short-lived") | `JWT_SECRET` |
| Access token (refresh) | same | 1 hour | `JWT_SECRET` |
| Refresh token | HttpOnly cookie + `refreshToken` field in the DB | JWT 30 days, cookie 7 days | `REFRESH_TOKEN_SECRET` |

## Staying logged in

`verifyToken` (middleware) returns **403** if no token is sent and **401** if it is invalid or expired. `authFetch` in the patient app reacts to 401:

1. `POST /api/auth/refresh-token` with the cookie.
2. The API verifies the JWT **and** checks it equals the `refreshToken` stored for that user, so a token from an older login is rejected.
3. A new 1-hour access token comes back; the original request is retried once.
4. If anything fails: clear `token` and `user`, go to `#/login`.

Only some components use `authFetch` (booking, stories); others call `fetch` with the token directly and do not refresh.

## Logging out

The navbar removes `user` (and `token`) from `localStorage`. There is no logout route, so the refresh cookie and the stored `refreshToken` stay valid until they expire. A `POST /api/auth/logout` that clears the cookie and nulls the DB field would end the session on the server too.

## Roles and authorisation

- The JWT carries `role`, but no middleware checks it. Authorisation is done by **ownership** inside controllers: e.g. `respondToAppointment` checks `appointment.doctor === req.user.id`.
- The role at login comes from the request body. A patient who sends `role: "doctor"` is looked up in `Doctors` and simply not found, so this is not an escalation, but a `requireRole("doctor")` middleware makes intent explicit.

## Known issues and fixes

| Issue | Risk | Fix |
|---|---|---|
| Login returns the full user, including `password` hash and `refreshToken` | Hash and token in `localStorage`, readable by any XSS | `toJSON` transform that deletes them |
| 30-day access token | A stolen token works for a month | 15-minute access token; rely on refresh |
| Cookie `Secure`/`SameSite=None` only when `ALLOWED_ORIGINS` is exactly one URL | Refresh breaks when a second origin is added | Base on `NODE_ENV === "production"` |
| No rate limit on `/login` | Password guessing | `express-rate-limit`, lockout after N failures |
| Doctor sign-up has no verification | Anyone can register as a doctor | Medical-council registration number + manual approval before listing |
