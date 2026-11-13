# Express backend

**Computer networks · Express backend.** How the Mediconnect API (Express + MongoDB on Render) handles the network: the request pipeline, CORS, cookies, uploads and the connections it opens.

## Where it sits

```mermaid
flowchart LR
  B["Browser<br/>patient / doctor app"] -->|"HTTPS, TLS terminated by Render's proxy"| R["Render edge proxy"]
  R --> N["Node.js process<br/>port 5000, hard-coded"]
  N -->|"MongoDB wire protocol over TLS<br/>mongodb+srv:// → DNS SRV lookup"| M[("MongoDB Atlas")]
  N -->|"HTTPS, Cloudinary SDK upload_stream"| C[("Cloudinary")]
```

## Life of one request: booking a slot

1. Browser sends `OPTIONS /api/appointments/request` (CORS preflight) because of the `Authorization` header.
2. `cors()` checks `Origin` against `ALLOWED_ORIGINS`; if listed it answers with `Access-Control-Allow-Origin: <origin>` and `Access-Control-Allow-Credentials: true`.
3. The real `POST` arrives. Middleware runs in order: `cookieParser()` → `express.json()` → `cors()` → router.
4. `verifyToken` reads `Authorization: Bearer <jwt>`; missing → **403**, invalid/expired → **401** (which triggers the client's refresh).
5. `requestAppointment` runs three Mongo round-trips (doctor, existing appointments, pending duplicate) and three writes.
6. Response: **201** with the appointment, or **400** "Time slot already booked."

## Routes and their HTTP semantics

| Mount | Examples | Notes |
|---|---|---|
| `/api/auth` | `POST /login`, `POST /register/user`, `POST /register/doctor`, `POST /refresh-token` | Credentials in the body, never the URL. |
| `/api/doctors` | `GET /doctors`, `GET /doctors/:id` | Public. Note the doubled `doctors` in the path. |
| `/api/appointments` | `POST /request`, `PATCH /respond`, `GET /user`, `GET /doctor`, `GET /slots` | `PATCH` for a partial change of status. |
| `/api/user/dashboard` | `GET /profile`, `GET /documents`, `POST /documents/upload`, `PUT /documents/grant-access` | `PUT` sets the grant (idempotent). |
| `/api/doctor/dashboard` | `GET/PUT /profile`, `POST/PUT/DELETE /availability`, `POST /upload-document/:userId` | `DELETE` with a JSON body (allowed, but some proxies drop it). |
| `/api/stories` | `POST /add`, `GET /doctor/:doctorId` | |
| `/api/users` | `GET /users/:id` | Public profile used by the QR page. |

### Status codes actually returned
`200`, `201` created, `400` validation / business rule, `401` bad token, `403` missing token or not your appointment, `404` not found, `500` anything thrown. There is no `409 Conflict` for a taken slot yet; it is the right code for it.

## CORS and the refresh cookie

```js title="server.js" principle="Allow-list origins; send credentials only to them"
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [];
app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);              // curl, server-to-server
    return allowedOrigins.includes(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
```

`login` sets the cookie with `secure` and `sameSite: "None"` **only** when `ALLOWED_ORIGINS` equals exactly `https://medconnect-user.netlify.app`. With two origins (patient + doctor app) the string no longer matches, the cookie becomes `SameSite=Lax`, and the browser stops sending it cross-site: refresh fails silently. Base the flag on `NODE_ENV === "production"` instead.

## Uploads on the wire

- **Patient upload:** `multer.memoryStorage()` buffers the whole file, then `cloudinary.uploader.upload_stream` sends it on. Two hops, the API pays for both.
- **Doctor upload:** `multer-storage-cloudinary` streams straight from the request to Cloudinary.
- Neither sets `limits.fileSize`; a 500 MB request is accepted and buffered. Add a limit and check MIME type.

## Tradeoffs

- **No rate limiting:** `/api/auth/login` accepts unlimited guesses. `express-rate-limit` (e.g. 10/min/IP) is a one-line fix.
- **No compression or `helmet`:** responses are uncompressed and lack security headers.
- **Port 5000 hard-coded:** works on Render because it detects the port, but `process.env.PORT` is the portable choice.
