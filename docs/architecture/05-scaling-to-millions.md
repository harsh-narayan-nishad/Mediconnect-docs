# Scaling to millions

What breaks first as Mediconnect grows from one city to a country, and the step-by-step path from one free instance to a horizontally scaled system.

## Load model

| Stage | Doctors | Patients | Bookings / day | Peak API req/s |
|---|---|---|---|---|
| Today | tens | hundreds | tens | < 1 |
| City | 500 | 50 k | 5 k | ~20 |
| State | 10 k | 2 M | 100 k | ~400 |
| Country | 200 k | 50 M | 2 M | ~8 k |

Search dominates reads (≈ 20 searches per booking). Bookings are few but must be correct. Files dominate storage.

## What breaks first, in order

1. **Cold starts** (today): the free instance sleeps. → Always-on instance.
2. **Search scans** (city): unanchored `$regex` + `skip` over all doctors. → Atlas Search / text index, cursor pagination, `select` only card fields, cache popular queries for 60 s.
3. **Double booking under load** (city): more concurrent clicks per popular doctor. → Unique index + atomic accept + short Redis holds.
4. **Single API instance** (state): CPU and memory limits, uploads buffered in RAM. → N stateless instances behind a load balancer; direct signed uploads to object storage.
5. **Notification fan-out** (state): emails/SMS inline would slow requests. → Queue + workers.
6. **Hot doctors** (country): one celebrity doctor's slot page gets thousands of reads per second. → Cache slot lists per (doctor, date) in Redis, invalidate on accept/cancel.
7. **Database size** (country): appointments in the billions over years. → Shard `Appointments` on `{ doctor: "hashed" }` (queries are per doctor); archive old years to cheaper storage.

## Target topology

```mermaid
flowchart LR
  U[Browsers / mobile] --> CDN[CDN\nstatic apps]
  U --> LB[Load balancer\nTLS, rate limit]
  LB --> A1[API] & A2[API] & A3[API]
  A1 & A2 & A3 --> R[(Redis\ncache, holds, rate limits)]
  A1 & A2 & A3 --> M[(MongoDB\nreplica set → sharded)]
  A1 & A2 & A3 --> Q[[Queue]]
  Q --> W[Workers\nnotifications, reminders,\nthumbnails, exports]
  A1 & A2 & A3 --> OS[(Object storage\nprivate, signed URLs)]
  A1 & A2 & A3 --> SR[Search\nAtlas Search / OpenSearch]
```

## Caching plan

| Data | Cache | TTL / invalidation |
|---|---|---|
| Doctor cards for a search query | Redis | 60 s |
| Doctor profile | Redis + CDN (public part only) | 5 min; purge on profile update |
| Slots for (doctor, date) | Redis | Purge on accept, cancel, availability change |
| Stories of a doctor | Redis | Purge on new story |
| Patient records | **never cached publicly** | Signed URL per view |

## Reliability targets

| Flow | Availability | Latency (p95) | Notes |
|---|---|---|---|
| Search | 99.9 % | 300 ms | Degrade to cached results if search is down |
| Slots | 99.9 % | 200 ms | |
| Book / accept | 99.95 % | 500 ms | Idempotency keys; retries safe |
| Records | 99.9 % | 1 s to first byte | |
| Video | Vendor SLA | — | Fallback: phone call number on the appointment |

## Cost awareness

At the city stage the whole system fits on one small API instance, an M10 Atlas cluster and the Cloudinary free tier. The jump in cost comes with video minutes and SMS, both per-use, so price consultations to cover them.
