# लाखों तक scaling

Mediconnect के एक शहर से पूरे देश तक बढ़ने पर पहले क्या टूटता है, और एक free instance से horizontally scaled system तक का क़दम-दर-क़दम रास्ता।

## Load model

| Stage | Doctors | Patients | Bookings / दिन | Peak API req/s |
|---|---|---|---|---|
| आज | दर्जनों | सैकड़ों | दर्जनों | < 1 |
| शहर | 500 | 50 k | 5 k | ~20 |
| राज्य | 10 k | 2 M | 100 k | ~400 |
| देश | 200 k | 50 M | 2 M | ~8 k |

Reads पर search हावी है (≈ हर booking पर 20 searches)। Bookings कम हैं पर सही होनी चाहिए। Storage पर files हावी हैं।

## पहले क्या टूटता है, क्रम से

1. **Cold starts** (आज): free instance सो जाता है। → Always-on instance।
2. **Search scans** (शहर): सभी doctors पर unanchored `$regex` + `skip`। → Atlas Search / text index, cursor pagination, सिर्फ़ card fields `select`, लोकप्रिय queries 60 s cache।
3. **Load में double booking** (शहर): लोकप्रिय doctor पर ज़्यादा concurrent clicks। → Unique index + atomic accept + छोटे Redis holds।
4. **Single API instance** (राज्य): CPU और memory सीमाएँ, uploads RAM में buffered। → Load balancer के पीछे N stateless instances; object storage पर direct signed uploads।
5. **Notification fan-out** (राज्य): inline emails/SMS requests धीमी करेंगे। → Queue + workers।
6. **Hot doctors** (देश): एक मशहूर doctor के slot page पर हर सेकंड हज़ारों reads। → हर (doctor, date) की slot lists Redis में cache, accept/cancel पर invalidate।
7. **Database size** (देश): सालों में अरबों appointments। → `Appointments` को `{ doctor: "hashed" }` पर shard करें (queries doctor-wise हैं); पुराने साल सस्ते storage में archive करें।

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
| किसी search query के doctor cards | Redis | 60 s |
| Doctor profile | Redis + CDN (सिर्फ़ public हिस्सा) | 5 min; profile update पर purge |
| (doctor, date) के slots | Redis | Accept, cancel, availability बदलाव पर purge |
| Doctor की stories | Redis | नई story पर purge |
| Patient records | **कभी public रूप से cache नहीं** | हर view पर signed URL |

## Reliability targets

| Flow | Availability | Latency (p95) | Notes |
|---|---|---|---|
| Search | 99.9 % | 300 ms | Search down हो तो cached नतीजों पर degrade |
| Slots | 99.9 % | 200 ms | |
| Book / accept | 99.95 % | 500 ms | Idempotency keys; retries सुरक्षित |
| Records | 99.9 % | पहले byte तक 1 s | |
| Video | Vendor SLA | — | Fallback: appointment पर phone call number |

## खर्च की समझ

शहर के stage पर पूरा system एक छोटे API instance, एक M10 Atlas cluster और Cloudinary free tier में आ जाता है। खर्च में उछाल video minutes और SMS के साथ आता है, दोनों per-use, इसलिए consultations की कीमत उन्हें cover करे।
