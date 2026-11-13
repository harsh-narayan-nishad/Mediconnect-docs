# Express backend

**Operating systems · Express backend.** The Mediconnect API is one Node.js process on Render. This page covers how that process schedules work, where it waits, how it uses memory, and the races that come from concurrency without threads.

## One process, one event loop

```mermaid
flowchart TB
  I["Render instance<br/>512 MB RAM, shared CPU"] --> P["node server.js<br/>one OS process"]
  P --> L["Main thread: event loop<br/>runs every middleware and controller"]
  P --> T["libuv thread pool, 4 threads<br/>bcrypt hashing, DNS lookups, file I/O"]
  P --> S["Sockets<br/>MongoDB pool, Cloudinary HTTPS,<br/>client connections"]
```

- **I/O does not block.** `await Doctor.findById(...)` hands the query to the MongoDB driver's socket and returns to the loop; other patients' requests run meanwhile.
- **CPU work does.** `bcrypt.hash(password, 10)` runs in the libuv pool (good), but a synchronous loop over 10 000 slots, or JSON-stringifying a huge response, runs on the main thread and stalls everyone.

## Concurrency without threads still races

Each `await` is a point where another request can run. That makes "check, then act" unsafe:

```js title="controllers/appointmentsController.js (condensed)" principle="Check-then-act is a race"
const existing = await Appointment.find({ doctor: doctorId, date, status: 'accepted' }); // (1) read
if (existing.map(a => a.startTime).includes(startTime)) return res.status(400)...;       // (2) check
await new Appointment({ doctor: doctorId, user: userId, date, startTime, ... }).save(); // (3) write
```

Two requests interleave as 1A, 1B, 2A, 2B, 3A, 3B: both see the slot free, both write. This is the same **TOCTOU** (time-of-check to time-of-use) race an OS course shows with two threads and a shared counter; the cure is the same idea, an **atomic** operation, provided here by the database. See [Concurrency and double-booking](../../../booking-engine/03-concurrency-and-double-booking.md).

## Memory

| Code | Memory behaviour |
|---|---|
| `multer.memoryStorage()` (patient upload) | The whole file is a `Buffer` in RAM until Cloudinary finishes. No `limits.fileSize`, so one 400 MB upload can push a 512 MB instance into an out-of-memory kill. |
| `CloudinaryStorage` (doctor upload) | Streams; constant memory. |
| `Doctor.find(query)` without `.select()` | Hydrates full Mongoose documents (with availability, stories ids, hashes) for 15 doctors per page: more heap and more GC than needed. `.lean()` + `.select()` cut both. |
| `user.documents` embedded array | Loaded whole on every grant or upload; grows with the patient's history. |

## Time and clocks

- `storyController.js` reads `new Date()` at **module load**. The process can live for days on Render, so "today" stays frozen at the deploy date. Clock reads belong inside the handler.
- Weekday detection uses the process's time zone (`TZ`, UTC on Render). Set `TZ` explicitly or, better, carry the doctor's zone in the data.
- JWT `exp` checks compare against the server clock; a skewed clock rejects valid tokens. Hosted platforms sync with NTP, but a small `clockTolerance` is a cheap safety net.

## Process lifecycle

1. `dotenv.config()` loads environment variables into `process.env`.
2. `mongoose.connect(MONGO_URI)` opens a connection pool; only on success does `app.listen(5000)` run, so the API never serves without a database.
3. On Render, a free instance is **suspended** after idle time and **cold-started** on the next request (several seconds of boot + Atlas connect).
4. There is no `SIGTERM` handler: in-flight requests are cut during a deploy. A graceful shutdown closes the HTTP server, waits for requests, then closes Mongo.
5. `seed.js` is a separate short-lived process: connect, `deleteMany`, `insertMany`, close.

## Tradeoffs

- **Single instance:** no coordination needed, but one crash is a full outage; Render restarts it, cold-start included.
- **Horizontal scaling later:** works because sessions are JWTs (no in-memory session store). Anything cached in process memory would then need Redis.
