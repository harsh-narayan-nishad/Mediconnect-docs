# 03 · Node.js and Express

Backend questions answered with the Mediconnect API (Express 4, ES modules, Mongoose 8).

## Express fundamentals

| Question | Answer | In Mediconnect |
|---|---|---|
| What is middleware? | A function `(req, res, next)` that can read/modify the request, respond, or pass control with `next()`. | `cookieParser`, `express.json`, `cors`, `verifyToken`, `multer`. |
| Does order matter? | Yes: middleware runs in registration order. | `express.json()` must run before controllers read `req.body`; `verifyToken` before handlers that need `req.user`. |
| Router vs app? | `express.Router()` groups routes; mounted with `app.use('/api/appointments', router)`. | Seven routers under `/api/*`. |
| How are errors handled? | Throwing in sync code reaches the error middleware `(err, req, res, next)`; in Express 4 async errors must be caught and passed to `next(err)`. | Each controller has its own `try/catch`; `errorHandler.js` exists but is not mounted. |
| `req.params` vs `req.query` vs `req.body`? | Path segments / query string / parsed body. | `/doctors/:id`, `/slots?doctorId&date`, booking JSON body. |

## Patterns to explain

- **Controller → model** today; **controller → service → repository** is the testable version ([OOPs · Express backend](../syllabus/04-core-cse/oops/02-express-backend.md)).
- **Validation:** none today beyond Mongoose schemas. Use `zod`/`joi` per route to reject bad input with `400` before touching the database.
- **Idempotency:** `PUT` replaces (grant access) and is safe to repeat; `POST /request` is not, so add an `Idempotency-Key`.
- **Uploads:** `multer.memoryStorage()` (buffer in RAM) vs `CloudinaryStorage` (stream). Always set `limits.fileSize`.

## Performance and scaling

| Question | Answer |
|---|---|
| Is Node single-threaded? | JavaScript runs on one thread per process; I/O and some work (bcrypt, DNS) use the libuv pool. CPU-heavy code blocks every request. |
| How do you use all CPU cores? | Several processes: `node:cluster`, PM2, or several container instances behind a load balancer. Works because sessions are JWTs. |
| How do you find a slow endpoint? | Log latency per route; use `--inspect` / clinic.js for CPU profiles; check MongoDB `explain()` for scans. |
| What would you cache? | Doctor cards per query (60 s), slot lists per (doctor, date) invalidated on accept/cancel — in Redis, not process memory, once there are several instances. |
| Graceful shutdown? | On `SIGTERM`: stop accepting connections (`server.close`), finish in-flight requests, close Mongo, exit. |

## Mediconnect-specific questions

1. *Why does the server only listen after `mongoose.connect` resolves?* — So no request is served without a database; the trade-off is slower cold start.
2. *Why is `GET /appointments/slots` public but reads an optional token?* — Anyone can see availability; a logged-in patient additionally sees which slot is "mine".
3. *What happens if Cloudinary is down during an upload?* — `upload_stream` calls back with an error and the API answers 500; the buffered file is lost. A retry with backoff or a direct-to-storage upload is better.
4. *How would you add notifications?* — Emit an event after accept/deny; a worker sends email/SMS; the request path never waits for it.
5. *Where does `req.user` come from?* — `verifyToken` decodes the JWT and sets `req.user = { id, role, iat, exp }` and `req.userId`.

## Coding exercises

- Write `requireRole(...roles)` middleware.
- Write an async wrapper `asyncHandler(fn)` that forwards rejections to `next`.
- Mount a central error handler that maps `NotFound`, `BadRequest`, `Conflict` and Mongo `E11000` to status codes.
- Add `express-rate-limit` to `/api/auth/login` (10 requests/minute/IP).
