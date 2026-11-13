# Design patterns and trade-offs

The architectural decisions in Mediconnect, the pattern behind each, and what was traded for it.

## Decisions

| Decision | Pattern | Gained | Gave up | Revisit when |
|---|---|---|---|---|
| One Express API for two frontends | Shared backend / modular monolith | One place for rules, one deploy | Teams cannot deploy parts independently | Several teams or very different load per part |
| MVC-ish layering: routes → controllers → models | Layered architecture (without a service layer) | Easy to follow for a small team | Rules mixed with HTTP code; hard to unit-test | Now: add services (see [OOPs · Express backend](../syllabus/04-core-cse/oops/02-express-backend.md)) |
| MongoDB with embedded arrays | Aggregate-oriented document model | One read per doctor / patient | Unbounded arrays, weak cross-document integrity | Documents per patient > a few hundred |
| JWT access + refresh cookie | Token-based stateless auth | Any instance can verify; no session store | Revocation is hard; tokens leak via XSS if in localStorage | Before handling real health data |
| Weekly availability, slots computed on read | Derived data (compute, don't store) | No slot table to keep in sync | Every slot request recomputes; booking can't lock a slot row | When slot holds or overbooking rules appear |
| Many pending requests per slot, doctor chooses | Request/approve workflow | Doctor control over the schedule | Patients wait; no instant confirmation | When patients expect instant booking |
| Files on Cloudinary, URL in Mongo | Claim-check pattern | API stays stateless; CDN delivery | Public URLs; two systems to keep consistent | Now, for privacy |
| ZEGOCLOUD UIKit | Buy over build | Video in a day | Per-minute cost, vendor lock-in | Volume makes self-hosting (LiveKit/mediasoup) cheaper |
| HashRouter on Netlify | Client-side routing | No server config; QR deep links just work | No SSR/SEO for doctor pages | Doctor pages should rank in search |
| Admin template for the doctor app | Template reuse | Polished UI quickly | Lots of unused demo pages; real flows missing | Now: wire appointments |

## Patterns inside the code

- **Middleware chain** (chain of responsibility) — `verifyToken`, `multer`, controller.
- **Repository via Mongoose models** — `Doctor.find`, `Appointment.findOne`; controllers never see raw driver calls.
- **Adapter / view model** — `getUserAppointments` returns `{ doctorName, time }` instead of raw documents.
- **Strategy by role** — `role === "doctor" ? Doctors : Users` picks the model at login.
- **Optimistic UI** — the new story is prepended without re-fetching.
- **Retry with refresh** — `authFetch` handles 401 once, then gives up.

## Anti-patterns to remove

| Anti-pattern | Example | Replace with |
|---|---|---|
| Check-then-act on shared state | Booking, one-story rule | Unique indexes, atomic updates |
| Duplicated relationship data | `Users.appointments`, `Doctors.appointments` | Query `Appointments` by field |
| Magic strings for hosts | `"https://backend-453n.onrender.com"` hard-coded across 12 files in the two apps | `import.meta.env.VITE_API_URL` |
| Commented-out old code as history | Old schemas above new ones | Git history |
| Secrets in client code | ZEGOCLOUD `serverSecret` | Server-minted tokens |
| Mass assignment | `findByIdAndUpdate(id, req.body)` | Allow-list (`pick(req.body, [...])`) |
