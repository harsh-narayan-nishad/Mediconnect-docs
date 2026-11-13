# Case study: doctor appointment platform design करें

एक national doctor-booking service का पूरा system-design walkthrough, वही interview सवाल जिसका छोटा रूप Mediconnect है। सामान्य 45-मिनट की संरचना पर चलता है।

## 1. स्पष्ट करें (5 min)

- **Users:** patients (web + mobile), doctors और clinic staff, admins।
- **Core features:** doctors खोजना, profile और reviews देखना, free slots देखना, book, cancel, reschedule, reminders, doctor schedule management।
- **Interview के दायरे से बाहर:** payments की details, insurance, prescriptions, video (देखें [telemedicine case study](telemedicine-platform.md))।
- **Scale:** 200 k doctors, 50 M registered patients, 2 M bookings/दिन, search-heavy (≈ 20:1 read:write)।
- **ज़रूरी:** double-booking नहीं; booking confirmation < 1 s; search p95 < 300 ms; health data सुरक्षित।

## 2. अनुमान (5 min)

| Item | संख्या |
|---|---|
| Bookings | 2 M/दिन ≈ औसत 23/s, सुबह के peak पर ~200/s |
| Searches | 40 M/दिन ≈ औसत 460/s, peak ~4 k/s |
| Slot views | 10 M/दिन |
| Appointment storage | 2 M × 365 × 500 B ≈ 365 GB/साल |
| Doctor profiles | 200 k × 10 KB = 2 GB (memory/cache में आ जाता है) |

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

| Store | Data | क्यों |
|---|---|---|
| Relational DB (Postgres) या MongoDB | doctors, schedules, appointments, patients | Bookings के लिए मज़बूत constraints (`UNIQUE(doctor_id, starts_at) WHERE status='confirmed'`) |
| Search engine (OpenSearch / Atlas Search) | denormalised doctor documents | Full-text, filters, geo, ranking |
| Redis | हर (doctor, date) का slot cache, TTL वाले holds, rate limits | Hot reads, अल्पकालिक state |
| Object storage | photos, documents | सस्ता, CDN-friendly |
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

## 6. गहराई: booking correctness (10 min)

1. **Slots derived हैं** weekly rules + exceptions (छुट्टी, holidays) से, read time पर, और हर (doctor, date) पर cached।
2. **Holds (optional):** `SET hold:{doctor}:{startsAt} {patient} NX PX 300000`। "आपके पास 5 मिनट हैं" वाला निष्पक्ष अनुभव देता है। Source of truth नहीं।
3. **Confirm:** confirmed `(doctor, starts_at)` पर unique constraint से सुरक्षित एक transaction / atomic insert। Conflict → `409`; client slots refresh करता है।
4. **Idempotency:** `Idempotency-Key` appointment के साथ stored; retries मूल response लौटाते हैं।
5. **Events:** `AppointmentConfirmed` → slot cache invalidate, confirmation भेजें, reminders schedule करें (T−24 h, T−1 h)।
6. **Cancellation:** atomic status बदलाव; event slot ख़ाली करता है (cache invalidation) और सूचना देता है।

## 7. गहराई: search (5 min)

- Doctor documents को नाम, specialties, भाषाएँ, clinic geo-point, fee, rating, next-available time के साथ index करें।
- Query = filters (city, specialty, language) + text + geo distance; relevance, दूरी, rating और **जल्दी उपलब्धता** (events से refresh) से rank करें।
- लोकप्रिय queries (city + specialty) 60 s cache करें।

## 8. Bottlenecks और trade-offs

| चिंता | Choice | Trade-off |
|---|---|---|
| लोकप्रिय doctor, हज़ारों देखने वाले | Slot cache + holds | Holds का दुरुपयोग हो सकता है; हर user के holds सीमित करें |
| Search ताज़गी बनाम खर्च | Event-driven re-index | "Next available" में कुछ सेकंड की बासीपन |
| Instant booking बनाम doctor approval | हर doctor के लिए configurable | Approval mode में pending requests की expiry चाहिए |
| Multi-region | हर देश का region; doctors अपने region में | Cross-region booking दुर्लभ है और धीमी हो सकती है |

## 9. Mediconnect से तुलना

| चिंता | यह design | Mediconnect आज |
|---|---|---|
| Double-booking | DB constraint | Code check (racy) |
| Slot cache | हर (doctor, date) पर Redis | हर request पर compute |
| Search | Search engine | `$regex` + `skip` |
| Notifications | Event-driven | कोई नहीं |
| Idempotency | Keys | आंशिक duplicate check |

यह अंतर-सूची ही [लाखों तक scaling](../architecture/05-scaling-to-millions.md) का roadmap है।
