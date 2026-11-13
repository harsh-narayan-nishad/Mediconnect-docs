# Production checklist

असली patients संभालने से पहले Mediconnect में क्या सच होना चाहिए। जोखिम के अनुसार groups में; हर line बदलने वाली file बताती है।

## ज़रूर ठीक करें (security और privacy)

| # | Item | कहाँ |
|---|---|---|
| 1 | किसी भी response में `password` या `refreshToken` कभी न भेजें (Users और Doctors पर `toJSON` transform) | `models/Users.js`, `models/Doctors.js` |
| 2 | Public doctor routes सिर्फ़ public fields लौटाएँ | `controllers/doctorDashboardController.js` (`getDoctors`, `getDoctorById`) |
| 3 | ZEGOCLOUD secret rotate करें; video tokens server पर बनाएँ | `src/components/VideoConfrence.jsx`, नया API route |
| 4 | Access tokens ≤ 15 मिनट; `POST /api/auth/logout` जोड़ें | `controllers/authController.js` |
| 5 | Cookie `secure` / `sameSite` `NODE_ENV` से, `ALLOWED_ORIGINS` से नहीं | `controllers/authController.js` |
| 6 | `/api/auth/*` पर rate-limit | `server.js` |
| 7 | `updateDoctorProfile` में editable fields की allow-list | `controllers/doctorDashboardController.js` |
| 8 | Private Cloudinary delivery + `access` check के बाद signed URLs | upload controllers |
| 9 | `accessExpiry` लागू करें; default `null` | `models/Users.js`, document readers |
| 10 | QR में signed, expire होने वाला token; profile route के लिए doctor ज़रूरी | `QrCodeGenerator.jsx`, `routes/userRoutes.js` |
| 11 | Upload limits (10 MB, MIME allow-list) | `middleware/uploadMiddleware.js` |
| 12 | `$regex` से पहले user input escape करें | `getDoctors` |
| 13 | Listing से पहले doctors verify करें (registration number + manual approval) | `registerDoctor`, admin flow |

## ज़रूर ठीक करें (correctness)

| # | Item | कहाँ |
|---|---|---|
| 14 | Accepted `{doctor, date, startTime}` के लिए unique index; atomic accept | `models/Appointments.js`, `respondToAppointment` |
| 15 | Validate करें कि `startTime` generated slot है | `requestAppointment` |
| 16 | Stories में "now" हर request पर निकालें | `controllers/storyController.js` |
| 17 | `RequestingFor` → `visitedFor` ठीक करें | `DoctorsProfile.jsx` |
| 18 | Stories पर unique index `{ user, doctor }` | `models/Stories.js` |
| 19 | एक `VITE_API_URL`; सभी calls `authFetch` से | patient app |
| 20 | `doctorate` नहीं, `degrees` खोजें | `getDoctors` |

## होना चाहिए (operations)

- Error handler mount करें; एक error shape `{ error: { code, message } }`।
- `helmet`, `compression`, `process.env.PORT`, graceful `SIGTERM` shutdown।
- [DBMS · Express backend](syllabus/04-core-cse/dbms/02-express-backend.md) में बताए indexes।
- Structured logs (request id, user id, route, latency) और uptime alerts।
- रोज़ Atlas backups, जाँचे हुए restore के साथ।
- Always-on instance (या clinic hours में keep-warm ping)।

## पहले automated tests

1. Booking race: एक ही slot पर 20 parallel `accept` calls → ठीक एक सफल।
2. Auth: login response में `password` नहीं; expired token → 401 → refresh → retry सफल।
3. Access: grant के बिना doctor को कोई document नहीं; expired grant को भी नहीं।
4. Stories: पिछली accepted visit के बिना कोई story नहीं; दूसरी story → 409।
5. Slots: UTC और Asia/Kolkata में weekday और past-date नियम।
