# Case study: design a doctor appointment platform

A full system-design walkthrough for a national doctor-booking service, the interview question Mediconnect is a small version of. Follows the usual 45-minute structure.

## 1. Clarify (5 min)

- **Users:** patients (web + mobile), doctors and clinic staff, admins.
- **Core features:** search doctors, view profile and reviews, see free slots, book, cancel, reschedule, reminders, doctor schedule management.
- **Out of scope for the interview:** payments detail, insurance, prescriptions, video (see the [telemedicine case study](telemedicine-platform.md)).
- **Scale:** 200 k doctors, 50 M registered patients, 2 M bookings/day, search-heavy (≈ 20:1 read:write).
- **Must:** no double-booking; booking confirmation < 1 s; search p95 < 300 ms; health data protected.

## 2. Estimates (5 min)

| Item | Number |
|---|---|
| Bookings | 2 M/day ≈ 23/s average, ~200/s at the morning peak |
| Searches | 40 M/day ≈ 460/s average, ~4 k/s peak |
| Slot views | 10 M/day |
| Appointment storage | 2 M × 365 × 500 B ≈ 365 GB/year |
| Doctor profiles | 200 k × 10 KB = 2 GB (fits in memory/cache) |

## 3. API (5 min)

```text
GET  /v1/doctors?q&city&specialty&lang&near=lat,lng&cursor     → cards
GET  /v1/doctors/{id}                                           → profile
GET  /v1/doctors/{id}/slots?date=YYYY-MM-DD                     → [{startsAt, state}]
POST /v1/holds            {doctorId, startsAt}                  → {holdId, expiresAt}     (optional, 5 min)
POST /v1/appointments     {holdId | doctorId+startsAt, reason}  Idempotency-Key           → 201 / 409
POST /v1/appointments/{id}/cancel | reschedule
PUT  /v1/doctors/{id}/schedule  (weekly rules + exceptions)
```

## 4. Data model (5 min)

| Store | Data | Why |
|---|---|---|
| Relational DB (Postgres) or MongoDB | doctors, schedules, appointments, patients | Strong constraints for bookings (`UNIQUE(doctor_id, starts_at) WHERE status='confirmed'`) |
| Search engine (OpenSearch / Atlas Search) | denormalised doctor documents | Full-text, filters, geo, ranking |
| Redis | slot cache per (doctor, date), holds with TTL, rate limits | Hot reads, short-lived state |
| Object storage | photos, documents | Cheap, CDN-friendly |
| Queue (Kafka / SQS) | booking events | Notifications, search re-index, analytics |

## 5. High-level design (10 min)

```mermaid
flowchart LR
  C[Apps] --> G[API gateway]
  G --> S[Search service] --> ES[(Search index)]
  G --> P[Profile service] --> DB[(Primary DB)]
  G --> B[Booking service] --> DB
  B --> R[(Redis\nholds + slot cache)]
  B --> K[[Event bus]]
  K --> N[Notification service\nSMS / email / push]
  K --> IX[Indexer] --> ES
  K --> A[Analytics]
  DB -. CDC .-> K
```

## 6. Deep dive: booking correctness (10 min)

1. **Slots are derived** from weekly rules + exceptions (leave, holidays) at read time and cached per (doctor, date).
2. **Holds (optional):** `SET hold:{doctor}:{startsAt} {patient} NX PX 300000`. Gives a fair "you have 5 minutes" experience. Not the source of truth.
3. **Confirm:** one transaction / atomic insert guarded by the unique constraint on confirmed `(doctor, starts_at)`. Conflict → `409`; client refreshes slots.
4. **Idempotency:** `Idempotency-Key` stored with the appointment; retries return the original response.
5. **Events:** `AppointmentConfirmed` → invalidate slot cache, send confirmation, schedule reminders (T−24 h, T−1 h).
6. **Cancellation:** atomic status change; event frees the slot (cache invalidation) and notifies.

## 7. Deep dive: search (5 min)

- Index doctor documents with name, specialties, languages, clinic geo-point, fee, rating, next-available time.
- Query = filters (city, specialty, language) + text + geo distance; rank by relevance, distance, rating and **availability soon** (refreshed by events).
- Cache popular queries (city + specialty) for 60 s.

## 8. Bottlenecks and trade-offs

| Concern | Choice | Trade-off |
|---|---|---|
| Popular doctor, thousands of viewers | Slot cache + holds | Holds can be gamed; cap holds per user |
| Search freshness vs cost | Event-driven re-index | Seconds of staleness in "next available" |
| Instant booking vs doctor approval | Configurable per doctor | Approval mode needs expiry of pending requests |
| Multi-region | Region per country; doctors pinned to their region | Cross-region booking is rare and can be slower |

## 9. How Mediconnect compares

| Concern | This design | Mediconnect today |
|---|---|---|
| Double-booking | DB constraint | Code check (racy) |
| Slot cache | Redis per (doctor, date) | Computed on every request |
| Search | Search engine | `$regex` + `skip` |
| Notifications | Event-driven | None |
| Idempotency | Keys | Partial duplicate check |

The gap list is the roadmap in [Scaling to millions](../architecture/05-scaling-to-millions.md).
