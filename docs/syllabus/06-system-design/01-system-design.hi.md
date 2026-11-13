# सिस्टम डिज़ाइन

Mediconnect का design जैसा आज है, और जिस design में इसे बढ़ना चाहिए। [Architecture](../../architecture/README.md) folder से पहले इसे पढ़ें, वह हर हिस्से में और गहराई तक जाता है।

## Requirements

**Functional**
1. Patients sign up करते हैं, doctors खोजते हैं (नाम, specialization, city, भाषा) और profile खोलते हैं।
2. Patients किसी तारीख़ के free slots देखते हैं और एक request करते हैं; doctors accept या deny करते हैं।
3. Patients medical records upload करते हैं और चुने हुए doctors के साथ share करते हैं, चाहें तो किसी तारीख़ तक।
4. Patient एक QR code दिखा सकता है जो doctor के लिए उनका profile खोलता है।
5. असली visit के बाद patient हर doctor पर एक story लिख सकता है।
6. Patient और doctor video room में मिल सकते हैं।

**Non-functional**
- **Bookings में speed से ज़्यादा correctness:** एक slot कभी दो लोगों को नहीं मिलता।
- **Privacy:** medical records सिर्फ़ patient और उनके चुने doctors को दिखें, और सिर्फ़ तब तक जब तक access है।
- **Availability:** search और profiles एक सेकंड से कम में load हों; booking धीमी हो सकती है पर चुपचाप fail न हो।
- **Cost:** आज free tiers पर चलता है (Netlify, Render, Atlas M0, Cloudinary free)।

## आज का design

```mermaid
flowchart LR
  P[Patient app\nReact + Vite\nNetlify] -->|HTTPS JSON + Bearer| API
  D[Doctor app\nReact + TS\nstatic host] -->|HTTPS JSON + Bearer| API
  API[Express API\nRender, 1 instance] -->|Mongoose| DB[(MongoDB Atlas)]
  API -->|upload stream| CL[(Cloudinary)]
  P <-->|WebRTC| Z[ZEGOCLOUD]
  P -->|images / PDFs| CL
```

एक API process, एक database, files CDN पर। आज के load के लिए यही सही shape है; कमज़ोरियाँ नियमों में हैं, boxes में नहीं (देखें [Challenges](../05-challenges.md))।

## Capacity estimate

मान लें एक शहर में launch: 500 doctors, 50 000 patients, रोज़ 5 000 bookings।

| मात्रा | अनुमान |
|---|---|
| Search requests | हर booking पर ~20 → 100 000/दिन ≈ औसत 1.2/s, peak ~10/s |
| Slot lookups | हर booking पर ~5 → 25 000/दिन |
| Booking writes | 5 000/दिन ≈ 0.06/s; सुबह 9–10 बजे peak शायद 2/s |
| Documents | हर patient के 2 × 1 MB → Cloudinary पर 100 GB |
| Appointment rows | 5 000 × 365 ≈ 1.8 M/साल × ~300 B ≈ 550 MB |

एक छोटा instance यह संभाल लेता है। Design का दबाव **correctness और privacy** है, throughput नहीं।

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

मुख्य बदलाव और क्यों:

1. Bookings के लिए **unique index + atomic accept**: correctness अब timing पर निर्भर नहीं।
2. **Short slot holds** (5 मिनट TTL वाली Redis key) ताकि form भर रहा patient किसी तेज़ व्यक्ति से slot न खोए।
3. मिनटों में expire होने वाले **signed URLs के साथ private files**; sign करने से पहले API `access` जाँचती है।
4. Notifications और reminders के लिए **job queue**, ताकि request path कभी email का इंतज़ार न करे।
5. हर appointment के लिए **API द्वारा बनाए video tokens**; secret browser से बाहर।
6. Gateway के पीछे **stateless API instances**; sessions सिर्फ़ JWTs हैं, इसलिए कोई भी instance कोई भी request संभाल सकता है।

## API sketch (target)

| Method और path | उद्देश्य |
|---|---|
| `GET /v1/doctors?q=&city=&specialization=&language=&cursor=` | Cursor pagination के साथ search |
| `GET /v1/doctors/:id/slots?date=` | Doctor के time zone में किसी तारीख़ के free slots |
| `POST /v1/appointments` (Idempotency-Key header) | Slot request |
| `POST /v1/appointments/:id/accept` · `/deny` · `/cancel` · `/complete` | State बदलाव, हर एक current state से जाँचा हुआ |
| `POST /v1/records` → signed upload URL | Record upload |
| `PUT /v1/records/:id/access/:doctorId` | Access देना या बढ़ाना |
| `DELETE /v1/records/:id/access/:doctorId` | Revoke |
| `POST /v1/share-tokens` | QR के लिए short-lived token |
| `POST /v1/appointments/:id/video-token` | Consultation में जुड़ना |
