# 01 · JavaScript

Core JavaScript सवाल, हर एक का जवाब इस बात के साथ कि Mediconnect में वह कहाँ दिखता है।

## Event loop और async

| सवाल | जवाब | Mediconnect में |
|---|---|---|
| `await` क्या करता है? | Promise settle होने तक async function रोकता है और control event loop को लौटाता है; बाकी microtask के रूप में चलता है। | हर controller: `await Doctor.findById(...)` बीच में दूसरी requests चलने देता है। |
| Microtask बनाम macrotask? | Promise callbacks (microtasks) current task के बाद और अगले timer/IO callback (macrotask) से पहले चलते हैं। | `await res.json()` की continuations `QrCodeGenerator` के अगले `setInterval` tick से पहले चलती हैं। |
| `async` code फिर भी race क्यों करता है? | हर `await` एक बिंदु है जहाँ दूसरा code चलता है; बीच में shared state बदल सकती है। | Booking का check-then-insert ([details](../booking-engine/03-concurrency-and-double-booking.md))। |
| `Promise.all` बनाम `allSettled`? | `all` पहली failure पर reject; `allSettled` सबका इंतज़ार करके हर एक बताता है। | Doctor profile doctor और stories parallel में fetch करता है; `allSettled` से stories fail होने पर भी page render होगा। |
| Fetch cancel कैसे करें? | `AbortController`; `signal` दें और `abort()` बुलाएँ। | Typing के दौरान out-of-order search नतीजों का fix। |

## Closures, scope और `this`

- **Closure:** function उस scope के variables याद रखता है जिसमें वह बना। `DoctorSearch` में `useCallback(node => {...}, [loading, hasMore])` `loading` और `hasMore` पर close करता है; dependency array closure को ताज़ा रखती है।
- **Stale closure bug:** callback जिसने पुरानी state value पकड़ रखी है। Dependencies, functional `setState(prev => ...)`, या ref से ठीक करें।
- **Module-level state भी closure है:** `storyController.js` module load होते समय `now` एक बार पकड़ लेता है — जमी घड़ी वाला bug।
- **`this`:** arrow functions अपना `this` bind नहीं करते; controllers सादे functions हैं, इसलिए वहाँ `this` मायने नहीं रखता।

## Types और values

| सवाल | जवाब | उदाहरण |
|---|---|---|
| `==` बनाम `===`? | `===` बिना coercion तुलना करता है। इसे इस्तेमाल करें। | `appointment.doctor.toString() !== doctorId` दो strings की तुलना करता है। |
| ObjectIds पर `.toString()` क्यों? | ObjectIds objects हैं; दो बराबर ids अलग objects हैं, इसलिए `===` fail होता है। | `respondToAppointment` में ownership checks। |
| `undefined` बनाम `ReferenceError` क्या है? | Declared पर unset variable पढ़ना `undefined` देता है; undeclared नाम पढ़ना error फेंकता है। | `handleSubmitStory` में `RequestingFor` एक `ReferenceError` फेंकता है। |
| Spread बनाम mutate? | `[...prev, ...next]` नई array बनाता है (React को बदलाव दिखता है); `push` mutate करता है। | Infinite scroll spread से जोड़ता है। |
| Dates? | `new Date("YYYY-MM-DD")` UTC midnight है; `toLocaleString` runtime का zone इस्तेमाल करता है। | Slot generation में weekday पहचान। |

## Modules

API **ES modules** (`"type": "module"`) इस्तेमाल करती है: `import`/`export`, top-level `await` allowed, file extensions ज़रूरी (`'./routes/authRoutes.js'`)। Imports एक बार evaluate होते हैं, इसलिए module-level code (जैसे जमा हुआ `now`) हर process में एक बार चलता है।

## Coding warm-ups (Mediconnect के स्वाद में)

1. `generateTimeSlots(start, end, interval)` लिखें जो कभी `end` पार न करे और `interval <= 0` reject करे।
2. `debounce(fn, ms)` लिखें और search box में इस्तेमाल करें।
3. Accepted appointments से O(n) में `startTime → userId` map लौटाएँ।
4. सुरक्षित `$regex` search के लिए `escapeRegex(s)` implement करें।
5. `retryOnce(fetcher, refresh)` implement करें — `authFetch` का मूल — refresh loops से बचाव के साथ।
