# Express backend

**Operating systems · Express backend।** Mediconnect API Render पर एक Node.js process है। यह page बताता है कि वह process काम कैसे schedule करता है, कहाँ इंतज़ार करता है, memory कैसे इस्तेमाल करता है, और threads के बिना concurrency से कौन-सी races आती हैं।

## एक process, एक event loop

```mermaid
flowchart TB
  I["Render instance<br/>512 MB RAM, shared CPU"] --> P["node server.js<br/>one OS process"]
  P --> L["Main thread: event loop<br/>runs every middleware and controller"]
  P --> T["libuv thread pool, 4 threads<br/>bcrypt hashing, DNS lookups, file I/O"]
  P --> S["Sockets<br/>MongoDB pool, Cloudinary HTTPS,<br/>client connections"]
```

- **I/O block नहीं करता।** `await Doctor.findById(...)` query को MongoDB driver के socket को देकर loop पर लौट आता है; बीच में दूसरे patients की requests चलती हैं।
- **CPU का काम करता है।** `bcrypt.hash(password, 10)` libuv pool में चलता है (अच्छा), पर 10 000 slots पर synchronous loop, या बहुत बड़े response को JSON-stringify करना, main thread पर चलता है और सबको रोकता है।

## Threads के बिना concurrency भी race करती है

हर `await` एक ऐसा बिंदु है जहाँ दूसरी request चल सकती है। इससे "पहले check, फिर काम" असुरक्षित हो जाता है:

```js title="controllers/appointmentsController.js (condensed)" principle="Check-then-act is a race"
const existing = await Appointment.find({ doctor: doctorId, date, status: 'accepted' }); // (1) read
if (existing.map(a => a.startTime).includes(startTime)) return res.status(400)...;       // (2) check
await new Appointment({ doctor: doctorId, user: userId, date, startTime, ... }).save(); // (3) write
```

दो requests 1A, 1B, 2A, 2B, 3A, 3B क्रम में आपस में गुँथ जाती हैं: दोनों को slot ख़ाली दिखता है, दोनों write करती हैं। यह वही **TOCTOU** (time-of-check to time-of-use) race है जो OS course में दो threads और shared counter से दिखाई जाती है; इलाज भी वही है, एक **atomic** operation, जो यहाँ database देता है। देखें [Concurrency और double-booking](../../../booking-engine/03-concurrency-and-double-booking.md)।

## Memory

| Code | Memory व्यवहार |
|---|---|
| `multer.memoryStorage()` (patient upload) | Cloudinary के ख़त्म होने तक पूरी file RAM में `Buffer` है। `limits.fileSize` नहीं, इसलिए एक 400 MB upload 512 MB instance को out-of-memory kill तक ले जा सकता है। |
| `CloudinaryStorage` (doctor upload) | Stream करता है; constant memory। |
| `.select()` के बिना `Doctor.find(query)` | हर page पर 15 doctors के पूरे Mongoose documents (availability, stories ids, hashes के साथ) बनाता है: ज़रूरत से ज़्यादा heap और GC। `.lean()` + `.select()` दोनों घटाते हैं। |
| `user.documents` embedded array | हर grant या upload पर पूरा load होता है; patient की history के साथ बढ़ता है। |

## समय और घड़ियाँ

- `storyController.js` `new Date()` **module load** पर पढ़ता है। Render पर process दिनों तक चल सकता है, इसलिए "आज" deploy की तारीख़ पर जमा रहता है। घड़ी handler के अंदर पढ़ी जानी चाहिए।
- Weekday पहचान process के time zone (`TZ`, Render पर UTC) पर निर्भर है। `TZ` साफ़ set करें, या बेहतर, doctor का zone data में रखें।
- JWT `exp` checks server की घड़ी से मिलाए जाते हैं; खिसकी हुई घड़ी valid tokens को reject करती है। Hosted platforms NTP से sync होते हैं, पर छोटा `clockTolerance` सस्ता safety net है।

## Process lifecycle

1. `dotenv.config()` environment variables को `process.env` में load करता है।
2. `mongoose.connect(MONGO_URI)` connection pool खोलता है; सफल होने पर ही `app.listen(5000)` चलता है, इसलिए API database के बिना कभी serve नहीं करती।
3. Render पर free instance idle समय के बाद **suspend** होता है और अगली request पर **cold-start** होता है (कई सेकंड boot + Atlas connect)।
4. `SIGTERM` handler नहीं है: deploy के दौरान चल रही requests कट जाती हैं। Graceful shutdown HTTP server बंद करता है, requests का इंतज़ार करता है, फिर Mongo बंद करता है।
5. `seed.js` एक अलग अल्पकालिक process है: connect, `deleteMany`, `insertMany`, close।

## Tradeoffs

- **Single instance:** coordination नहीं चाहिए, पर एक crash पूरा outage है; Render उसे restart करता है, cold-start समेत।
- **बाद में horizontal scaling:** चलेगा क्योंकि sessions JWTs हैं (in-memory session store नहीं)। Process memory में cache की गई कोई भी चीज़ तब Redis में जानी होगी।
