# Design patterns और trade-offs

Mediconnect के architectural फ़ैसले, हर एक के पीछे का pattern, और उसके बदले क्या छोड़ा गया।

## फ़ैसले

| फ़ैसला | Pattern | मिला | छोड़ा | कब दोबारा सोचें |
|---|---|---|---|---|
| दो frontends के लिए एक Express API | Shared backend / modular monolith | नियमों की एक जगह, एक deploy | Teams हिस्सों को अलग-अलग deploy नहीं कर सकतीं | कई teams या हर हिस्से का बहुत अलग load |
| MVC-जैसी layering: routes → controllers → models | Layered architecture (service layer के बिना) | छोटी team के लिए समझना आसान | नियम HTTP code में मिले हुए; unit-test कठिन | अभी: services जोड़ें (देखें [OOPs · Express backend](../syllabus/04-core-cse/oops/02-express-backend.md)) |
| Embedded arrays के साथ MongoDB | Aggregate-oriented document model | हर doctor / patient पर एक read | असीमित arrays, documents के पार कमज़ोर integrity | हर patient पर कुछ सौ से ज़्यादा documents |
| JWT access + refresh cookie | Token-based stateless auth | कोई भी instance verify कर सकता है; session store नहीं | Revocation कठिन; localStorage में हों तो XSS से tokens leak | असली health data संभालने से पहले |
| Weekly availability, slots read पर निकाले जाते हैं | Derived data (store न करें, compute करें) | Sync रखने को कोई slot table नहीं | हर slot request दोबारा compute; booking किसी slot row को lock नहीं कर सकती | जब slot holds या overbooking नियम आएँ |
| हर slot पर कई pending requests, doctor चुनता है | Request/approve workflow | Schedule पर doctor का नियंत्रण | Patients इंतज़ार करते हैं; तुरंत confirmation नहीं | जब patients तुरंत booking की उम्मीद करें |
| Files Cloudinary पर, URL Mongo में | Claim-check pattern | API stateless रहती है; CDN delivery | Public URLs; consistent रखने को दो systems | अभी, privacy के लिए |
| ZEGOCLOUD UIKit | Build की जगह buy | एक दिन में video | Per-minute खर्च, vendor lock-in | जब volume self-hosting (LiveKit/mediasoup) को सस्ता बना दे |
| Netlify पर HashRouter | Client-side routing | Server config नहीं; QR deep links बस चलते हैं | Doctor pages के लिए SSR/SEO नहीं | जब doctor pages को search में rank करना हो |
| Doctor app के लिए admin template | Template reuse | जल्दी polished UI | बहुत-से बेकार demo pages; असली flows ग़ायब | अभी: appointments जोड़ें |

## Code के अंदर patterns

- **Middleware chain** (chain of responsibility) — `verifyToken`, `multer`, controller।
- **Mongoose models से repository** — `Doctor.find`, `Appointment.findOne`; controllers कभी raw driver calls नहीं देखते।
- **Adapter / view model** — `getUserAppointments` raw documents की जगह `{ doctorName, time }` लौटाता है।
- **Role के हिसाब से strategy** — login पर `role === "doctor" ? Doctors : Users` model चुनता है।
- **Optimistic UI** — नई story बिना re-fetch के ऊपर जुड़ जाती है।
- **Refresh के साथ retry** — `authFetch` 401 को एक बार संभालता है, फिर हार मान लेता है।

## हटाने लायक anti-patterns

| Anti-pattern | उदाहरण | किससे बदलें |
|---|---|---|
| Shared state पर check-then-act | Booking, one-story नियम | Unique indexes, atomic updates |
| दोहराया हुआ relationship data | `Users.appointments`, `Doctors.appointments` | Field से `Appointments` query करें |
| Hosts के लिए magic strings | `"https://backend-453n.onrender.com"` दोनों apps की 12 files में hard-coded | `import.meta.env.VITE_API_URL` |
| History के रूप में commented-out पुराना code | नए schemas के ऊपर पुराने | Git history |
| Client code में secrets | ZEGOCLOUD `serverSecret` | Server पर बने tokens |
| Mass assignment | `findByIdAndUpdate(id, req.body)` | Allow-list (`pick(req.body, [...])`) |
