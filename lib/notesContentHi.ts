import type { NoteSection } from "@/lib/notesContent";

/** The same notes in Hindi (technical terms stay in English, as in the Pacewise docs). */
export const NOTES_HI: NoteSection[] = [
  {
    id: "cn",
    title: "कंप्यूटर नेटवर्क्स",
    summary: "Patient app, doctor app, Express API, MongoDB, Cloudinary और ZEGOCLOUD आपस में कैसे बात करते हैं।",
    items: [
      { topic: "HTTP request / response और REST", used: "दोनों React apps Express API को HTTPS पर JSON भेजते हैं: search के लिए GET /api/doctors/doctors, booking के लिए POST /api/appointments/request, doctor के जवाब के लिए PATCH /api/appointments/respond।", tradeoff: "Stateless calls scale और debug करना आसान है, लेकिन server खुद 'आपका appointment accept हुआ' नहीं भेज सकता; patient को अगली fetch पर ही पता चलता है।" },
      { topic: "Credentials के साथ CORS", used: "server.js सिर्फ़ ALLOWED_ORIGINS वाले origins को allow करता है और credentials: true रखता है, ताकि browser HttpOnly refresh-token cookie cross-site (Netlify → Render) भेज सके।", tradeoff: "Cross-site cookie के लिए SameSite=None; Secure चाहिए, जो code तभी लगाता है जब ALLOWED_ORIGINS बिल्कुल एक URL के बराबर हो। दूसरा origin जोड़ते ही refresh चुपचाप टूट जाता है।" },
      { topic: "Access token + refresh cookie", used: "Login एक JWT लौटाता है (localStorage में) और refreshToken cookie set करता है। 401 आने पर authFetch एक बार POST /api/auth/refresh-token से retry करता है।", tradeoff: "Bearer token सरल है, पर localStorage किसी भी XSS से पढ़ा जा सकता है। Cookie वाला हिस्सा सुरक्षित है, लेकिन access token 30 दिन चलता है, जिससे ज़्यादातर फ़ायदा खत्म हो जाता है।" },
      { topic: "Third-party traffic", used: "Uploads: browser → API (multer, memory में) → Cloudinary; video calls: browser ↔ ZEGOCLOUD, WebRTC पर, API को छुए बिना।", tradeoff: "File को API से गुज़ारना authorise करने में आसान है पर bandwidth दोगुनी होती है; signed direct upload से बचत होती है। WebRTC low-latency है पर सख़्त networks पर TURN servers चाहिए।" },
      { topic: "Cold starts और latency", used: "API Render के free tier (backend-453n.onrender.com) पर चलती है, जो idle होने पर सो जाती है; रुकने के बाद पहली request में कई सेकंड लगते हैं।", tradeoff: "खर्च शून्य, पर दिन की पहली doctor search टूटी हुई लगती है। Paid instance या keep-warm ping से ठीक होता है, कीमत के साथ।" },
    ],
  },
  {
    id: "os",
    title: "ऑपरेटिंग सिस्टम्स",
    summary: "Processes, event loop, memory और समय: एक booking platform पर इनका असर।",
    items: [
      { topic: "Single-threaded event loop", used: "Express हर request एक ही Node.js event loop पर चलाता है; Mongoose और Cloudinary पर await करने से बाकी requests बीच में चलती हैं।", tradeoff: "Locks या threads की चिंता नहीं, पर CPU-heavy काम (जैसे PDF report बनाना) हर patient को रोक देगा। ऐसा काम worker या queue में होना चाहिए।" },
      { topic: "Race conditions (check-then-act)", used: "requestAppointment पहले accepted appointments पढ़ता है, फिर नया insert करता है। एक ही slot पर दो patients का click दोनों को check पार करा सकता है।", tradeoff: "Code सरल है, पर यह classic TOCTOU race है। Unique index या atomic findOneAndUpdate database को अकेला निर्णायक बनाता है।" },
      { topic: "Memory buffering", used: "Patient upload route multer.memoryStorage() इस्तेमाल करता है, यानी पूरी file Cloudinary पर stream होने से पहले RAM में रहती है।", tradeoff: "तेज़ और disk की ज़रूरत नहीं, पर एक साथ दस 20 MB uploads = 512 MB free instance पर 200 MB। File-size limit या streaming upload ज़रूरी है।" },
      { topic: "Clocks और time zones", used: "Slots 'HH:MM' strings हैं; weekday server पर new Date(date).toLocaleString से निकलता है, और storyController current time module load होते ही एक बार पढ़ लेता है।", tradeoff: "Strings compare करना आसान है, पर server का time zone (Render पर UTC) weekday तय करता है, और module-level 'now' process restart तक जमा रहता है।" },
      { topic: "Process lifecycle", used: "server.js mongoose.connect सफल होने के बाद ही listen करता है; seed.js अपना connection खुद खोलता और बंद करता है।", tradeoff: "Database के बिना requests serve नहीं होतीं, पर graceful shutdown या reconnect strategy नहीं है, इसलिए Atlas connection गिरने पर 500 errors आते हैं।" },
    ],
  },
  {
    id: "oop",
    title: "ऑब्जेक्ट-ओरिएंटेड प्रोग्रामिंग",
    summary: "Classes, encapsulation और polymorphism कहाँ दिखते हैं (और कहाँ सादे functions चुने गए)।",
    items: [
      { topic: "Models as classes", used: "हर Mongoose model (Users, Doctors, Appointments, Stories) एक class है: new Appointment({...}).save(), schema-level validation और status: pending | accepted | denied | completed जैसे enums के साथ।", tradeoff: "Validation data के पास रहता है, पर business rules (status कौन बदल सकता है) model के methods की जगह controllers में बिखरे हैं।" },
      { topic: "Role के हिसाब से polymorphism", used: "login run time पर model चुनता है: const Model = role === 'doctor' ? Doctors : Users। दोनों का findOne / compare / save shape एक जैसा है।", tradeoff: "दो तरह के accounts के लिए एक login route, पर role request body से आता है, यानी कौन-सी table खोजनी है यह client बताता है।" },
      { topic: "Middleware: chain of responsibility", used: "verifyToken → multer upload → controller: हर कड़ी request संभालती है या next() से आगे भेजती है।", tradeoff: "छोटे, reusable टुकड़े; पर क्रम मायने रखता है और किसी कड़ी के अंदर की error पकड़ी न जाए तो request लटक जाती है।" },
      { topic: "Encapsulation का रिसाव", used: "login पूरा user document लौटाता है, bcrypt hash और refreshToken समेत, और updateDoctorProfile req.body सीधे document में लिख देता है।", tradeoff: "Code कम, पर internal fields बाहर निकलते हैं। toJSON transform और editable fields की allow-list encapsulation वापस लाती है।" },
      { topic: "UI में composition", used: "Patient app shadcn/Radix primitives (Card, Dialog, Tabs, Calendar) को DoctorsProfile जैसे pages में जोड़ता है।", tradeoff: "एक जैसे, accessible building blocks, पर 490-line page component fetching, state और layout मिला देता है; custom hooks उन्हें अलग करेंगे।" },
    ],
  },
  {
    id: "dbms",
    title: "डेटाबेस मैनेजमेंट सिस्टम्स",
    summary: "MongoDB doctors, patients, appointments और medical-document access कैसे store करता है।",
    items: [
      { topic: "Document model और references", used: "Appointments, Users और Doctors को ObjectId से refer करते हैं और पढ़ते समय populate होते हैं (populate('doctor', 'fullname specialization'))।", tradeoff: "Flexible schema और read time पर आसान joins, पर populate = N extra queries; hot read paths को doctorName जैसे denormalised fields चाहिए।" },
      { topic: "Embedded arrays", used: "Patient के documents (file URL, author, expiry वाली access list) Users document के अंदर embedded हैं; doctor की availability (day, timeRanges, slotInterval) Doctors में।", tradeoff: "एक read में सब मिलता है, पर document असीमित बढ़ता है (16 MB सीमा) और access checks index इस्तेमाल नहीं कर सकते।" },
      { topic: "Indexes और search", used: "Doctor search name, description और specialization पर case-insensitive $regex और skip/limit pagination इस्तेमाल करती है।", tradeoff: "Setup नहीं चाहिए, पर unanchored regex हर document scan करता है और skip हर page के साथ धीमा होता है। Text या Atlas Search index और cursor pagination scale करते हैं।" },
      { topic: "Transactions के बिना consistency", used: "Booking एक appointment insert करती है, फिर उसका id अलग-अलग writes में Users.appointments और Doctors.appointments में push करती है।", tradeoff: "तीन writes सरल हैं, पर बीच में crash होने पर dangling references बचते हैं। Multi-document transaction, या duplicated arrays हटाकर field से query करना, समस्या खत्म करता है।" },
      { topic: "Integrity rules", used: "Uniqueness सिर्फ़ email पर है। हर (user, doctor) पर एक story और हर (doctor, date, startTime) पर एक booking code में लागू होती है।", tradeoff: "बदलना आसान, पर code checks में race होती है। Compound unique indexes से database इसकी गारंटी देता है।" },
    ],
  },
];
