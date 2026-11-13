# Express backend

**Computer networks · Express backend।** Mediconnect API (Render पर Express + MongoDB) network को कैसे संभालती है: request pipeline, CORS, cookies, uploads और जो connections वह खोलती है।

## यह कहाँ बैठता है

```mermaid
flowchart LR
  B["Browser<br/>patient / doctor app"] -->|"HTTPS, TLS terminated by Render's proxy"| R["Render edge proxy"]
  R --> N["Node.js process<br/>port 5000, hard-coded"]
  N -->|"MongoDB wire protocol over TLS<br/>mongodb+srv:// → DNS SRV lookup"| M[("MongoDB Atlas")]
  N -->|"HTTPS, Cloudinary SDK upload_stream"| C[("Cloudinary")]
```

## एक request का जीवन: slot book करना

1. `Authorization` header की वजह से browser `OPTIONS /api/appointments/request` (CORS preflight) भेजता है।
2. `cors()` `Origin` को `ALLOWED_ORIGINS` से मिलाता है; listed हो तो `Access-Control-Allow-Origin: <origin>` और `Access-Control-Allow-Credentials: true` लौटाता है।
3. असली `POST` आता है। Middleware क्रम से चलते हैं: `cookieParser()` → `express.json()` → `cors()` → router।
4. `verifyToken` `Authorization: Bearer <jwt>` पढ़ता है; न हो → **403**, invalid/expired → **401** (जो client का refresh चलाता है)।
5. `requestAppointment` तीन Mongo round-trips (doctor, मौजूदा appointments, pending duplicate) और तीन writes करता है।
6. Response: appointment के साथ **201**, या **400** "Time slot already booked."

## Routes और उनके HTTP अर्थ

| Mount | उदाहरण | Notes |
|---|---|---|
| `/api/auth` | `POST /login`, `POST /register/user`, `POST /register/doctor`, `POST /refresh-token` | Credentials body में, URL में कभी नहीं। |
| `/api/doctors` | `GET /doctors`, `GET /doctors/:id` | Public। Path में दोहरा `doctors` ध्यान दें। |
| `/api/appointments` | `POST /request`, `PATCH /respond`, `GET /user`, `GET /doctor`, `GET /slots` | Status के आंशिक बदलाव के लिए `PATCH`। |
| `/api/user/dashboard` | `GET /profile`, `GET /documents`, `POST /documents/upload`, `PUT /documents/grant-access` | `PUT` grant set करता है (idempotent)। |
| `/api/doctor/dashboard` | `GET/PUT /profile`, `POST/PUT/DELETE /availability`, `POST /upload-document/:userId` | JSON body के साथ `DELETE` (allowed, पर कुछ proxies उसे गिरा देते हैं)। |
| `/api/stories` | `POST /add`, `GET /doctor/:doctorId` | |
| `/api/users` | `GET /users/:id` | QR page द्वारा इस्तेमाल होने वाला public profile। |

### असल में लौटने वाले status codes
`200`, `201` created, `400` validation / business rule, `401` गलत token, `403` token नहीं या appointment आपका नहीं, `404` not found, `500` कुछ भी thrown। लिए जा चुके slot के लिए अभी `409 Conflict` नहीं है; उसके लिए वही सही code है।

## CORS और refresh cookie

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

`login` cookie को `secure` और `sameSite: "None"` के साथ **सिर्फ़** तब set करता है जब `ALLOWED_ORIGINS` बिल्कुल `https://medconnect-user.netlify.app` हो। दो origins (patient + doctor app) होने पर string मेल नहीं खाती, cookie `SameSite=Lax` बन जाती है, और browser उसे cross-site भेजना बंद कर देता है: refresh चुपचाप fail। इसकी जगह flag को `NODE_ENV === "production"` पर आधारित करें।

## Wire पर uploads

- **Patient upload:** `multer.memoryStorage()` पूरी file buffer करता है, फिर `cloudinary.uploader.upload_stream` उसे आगे भेजता है। दो hops, दोनों का खर्च API पर।
- **Doctor upload:** `multer-storage-cloudinary` request से सीधे Cloudinary पर stream करता है।
- दोनों में `limits.fileSize` नहीं है; 500 MB की request भी accept और buffer होती है। Limit जोड़ें और MIME type जाँचें।

## Tradeoffs

- **Rate limiting नहीं:** `/api/auth/login` असीमित अंदाज़े स्वीकार करता है। `express-rate-limit` (जैसे 10/min/IP) एक-line का fix है।
- **Compression या `helmet` नहीं:** responses uncompressed हैं और security headers नहीं हैं।
- **Port 5000 hard-coded:** Render पर चलता है क्योंकि वह port पहचान लेता है, पर portable choice `process.env.PORT` है।
