# System Design

Mediconnect's design as it is today, and the design it should grow into. Read this before the [Architecture](../../architecture/README.md) folder, which goes deeper on each part.

## Requirements

**Functional**
1. Patients sign up, search doctors (name, specialization, city, language) and open a profile.
2. Patients see free slots for a date and request one; doctors accept or deny.
3. Patients upload medical records and share them with chosen doctors, optionally until a date.
4. A patient can show a QR code that opens their profile for a doctor.
5. After a real visit, a patient can leave one story per doctor.
6. Patient and doctor can meet in a video room.

**Non-functional**
- **Correctness over speed for bookings:** a slot is never given to two people.
- **Privacy:** medical records are visible only to the patient and doctors they chose, and only while access lasts.
- **Availability:** search and profiles should load in under a second; booking can be slower but must not fail silently.
- **Cost:** runs on free tiers today (Netlify, Render, Atlas M0, Cloudinary free).

## Today's design

```mermaid
flowchart LR
  P[Patient app\nReact + Vite\nNetlify] -->|HTTPS JSON + Bearer| API
  D[Doctor app\nReact + TS\nstatic host] -->|HTTPS JSON + Bearer| API
  API[Express API\nRender, 1 instance] -->|Mongoose| DB[(MongoDB Atlas)]
  API -->|upload stream| CL[(Cloudinary)]
  P <-->|WebRTC| Z[ZEGOCLOUD]
  P -->|images / PDFs| CL
```

One API process, one database, files on a CDN. This is the right shape for the current load; the weaknesses are in the rules, not the boxes (see [Challenges](../05-challenges.md)).

## Capacity estimate

Assume a city launch: 500 doctors, 50 000 patients, 5 000 bookings a day.

| Quantity | Estimate |
|---|---|
| Search requests | ~20 per booking → 100 000/day ≈ 1.2/s average, ~10/s peak |
| Slot lookups | ~5 per booking → 25 000/day |
| Booking writes | 5 000/day ≈ 0.06/s; peak at 9–10 am maybe 2/s |
| Documents | 2 per patient × 1 MB → 100 GB on Cloudinary |
| Appointment rows | 5 000 × 365 ≈ 1.8 M/year × ~300 B ≈ 550 MB |

A single small instance handles this. The design pressure is **correctness and privacy**, not throughput.

## Target design

```mermaid
flowchart LR
  subgraph Clients
    P[Patient app]
    D[Doctor app]
  end
  P & D --> GW[API gateway\nrate limit, auth]
  GW --> API[Express API x N\nstateless]
  API --> DB[(MongoDB\nunique indexes,\ntransactions)]
  API --> R[(Redis\nslot cache,\nshort holds)]
  API --> Q[[Job queue]]
  Q --> N[Notifier\nemail / SMS / push]
  API --> S3[(Private file store\nsigned URLs)]
  API --> V[Video token service]
```

Key changes and why:

1. **Unique index + atomic accept** for bookings: correctness no longer depends on timing.
2. **Short slot holds** (Redis key with a 5-minute TTL) so a patient who is filling in the form does not lose the slot to someone faster.
3. **Private files with signed URLs** that expire in minutes; the API checks `access` before signing.
4. **Job queue** for notifications and reminders, so the request path never waits on email.
5. **Video tokens minted by the API** per appointment; the secret leaves the browser.
6. **Stateless API instances** behind a gateway; sessions are only JWTs, so any instance can serve any request.

## API sketch (target)

| Method and path | Purpose |
|---|---|
| `GET /v1/doctors?q=&city=&specialization=&language=&cursor=` | Search with cursor pagination |
| `GET /v1/doctors/:id/slots?date=` | Free slots for a date in the doctor's time zone |
| `POST /v1/appointments` (Idempotency-Key header) | Request a slot |
| `POST /v1/appointments/:id/accept` · `/deny` · `/cancel` · `/complete` | State changes, each checked against the current state |
| `POST /v1/records` → signed upload URL | Upload a record |
| `PUT /v1/records/:id/access/:doctorId` | Grant or extend access |
| `DELETE /v1/records/:id/access/:doctorId` | Revoke |
| `POST /v1/share-tokens` | Short-lived token for the QR |
| `POST /v1/appointments/:id/video-token` | Join the consultation |
