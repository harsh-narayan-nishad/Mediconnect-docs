# Challenges

Mediconnect बनाते समय आई कठिन समस्याएँ, आज code में वे कैसी दिखती हैं, और उनका fix। Patients पर असर के क्रम में।

## 1. दो patients, एक slot

**क्या होता है।** `requestAppointment` doctor के accepted appointments पढ़ता है, देखता है कि start time ख़ाली है, फिर insert करता है। साथ आने वाली दो requests दोनों check पार कर लेती हैं। Pending requests गिनी ही नहीं जातीं, इसलिए दस patients एक ही 10:00 slot request कर सकते हैं।

**Fix.** Database को फ़ैसला करने दें: accepted appointments के लिए `{ doctor, date, startTime }` पर partial unique index, और accept एक atomic update से जो fail हो जाए अगर slot पहले से किसी के पास है। पूरा विवरण: [Concurrency और double-booking](../booking-engine/03-concurrency-and-double-booking.md)।

## 2. Secrets और hashes का server से बाहर जाना

**क्या होता है।**
- `login` पूरा user document लौटाता है: bcrypt `password` hash और `refreshToken` browser तक पहुँचकर `localStorage` में save होते हैं।
- `GET /api/doctors/doctors` और `/doctors/:id` पूरे doctor documents लौटाते हैं, यानी हर doctor का password hash public है।
- ZEGOCLOUD `serverSecret` `VideoConfrence.jsx` में hard-coded है और JavaScript bundle में चला जाता है।

**Fix.** दोनों schemas पर `toJSON` transform जो `password` और `refreshToken` हटाए; public queries पर `.select()`; video tokens server पर बनाएँ। देखें [Security audit](../research/01-security-audit.md)।

## 3. समय दिखने से कठिन है

**क्या होता है।**
- Slots `"HH:MM"` strings हैं और weekday server पर `new Date(date).toLocaleString("en-US", { weekday: "long" })` से आता है। Render (UTC) पर `YYYY-MM-DD` date के लिए यह सही है; UTC से पश्चिम वाले server पर weekday एक दिन पीछे खिसक जाता है।
- `storyController.js` `now`, `todayDateOnly` और `currentTime` एक बार, module load पर, निकालता है। दिनों बाद भी "visit हो चुकी है?" का जवाब deploy के समय से दिया जाता है।

**Fix.** Doctor का time zone store करें, उसी से slot instants बनाएँ, और "now" request handler के अंदर निकालें।

## 4. Medical records पर access control

**क्या होता है।** Schema हर document के लिए `access[{ doctor, accessExpiry }]` रखता है, पर कोई read expiry नहीं जाँचता। Default `accessExpiry: 10` 1 जनवरी 1970 बन जाता है। `grantAccessToDoctor` एक *document* id `doctor.sharedDocuments` में डालता है, जो *Users* को refer करता है, इसलिए "मेरे साथ shared documents" कभी resolve नहीं होता।

**Fix.** हर read में `accessExpiry > now` जाँचें, `sharedDocuments` में patient id रखें, और हर access log करें।

## 5. QR code एक public page खोलता है

**क्या होता है।** QR में `https://medconnect-user.netlify.app/#/User-page/<userId>` है। वह page `GET /api/users/users/:id` बुलाता है, जिसे login नहीं चाहिए और जो किसी भी id का नाम, जन्मतिथि, gender और photo लौटा देता है।

**Fix.** Raw id की जगह short-lived, signed share token encode करें, और documents देखने के लिए doctor login ज़रूरी करें।

## 6. API base URLs में असंगति

**क्या होता है।** `authFetch` में एक `BASE_URL` है, पर ज़्यादातर components सीधे `https://backend-453n.onrender.com` बुलाते हैं, और `SignUp.jsx` एक अलग host, `med-connect-backend.onrender.com`, पर post करता है।

**Fix.** एक `VITE_API_URL` environment variable और हर call `authFetch` से।

## 7. छोटे bugs, बड़े लक्षण

| लक्षण | कारण |
|---|---|
| हर story submit पर "Something went wrong" | `handleSubmitStory` `visitedFor: RequestingFor` भेजता है, जो undefined variable है |
| Appointment accept करने पर availability कभी booked नहीं होती | Update `availability.startTime` को target करता है, जो field अब schema में नहीं है (वह `timeRanges` में चला गया) |
| Degree से search कुछ नहीं ढूँढता | Query `doctorate` खोजती है, जिसका नाम अब `degrees` है |
| Free-tier API पहली call में कई सेकंड लेती है | Render idle services को सुला देता है |

## 8. Doctor app ज़्यादातर template है

सिर्फ़ sign in और sign up API बुलाते हैं। Dashboard के metrics, chart, demographics और "Recent appointments" static sample data हैं, और doctor अभी UI से requests accept या deny नहीं कर सकता, जबकि `PATCH /api/appointments/respond` मौजूद है।
