# Doctor search और patient stories

Patients doctor कैसे खोजते हैं (search, filters, infinite scroll), doctor profile क्या दिखाता है, और verified patient stories कैसे काम करती हैं।

## Search

### Entry points
- Home page का hero search (`ui/Search.jsx`) term को `searchHistory` (आख़िरी 10) में save करता है और term को router state में रखकर `#/doctor-search` पर जाता है। Footer search (`ui/Search3.jsx`) term दिए बिना जाता है, इसलिए search page बिना filter के खुलता है।
- Search page (`DoctorSearch.jsx`) में चार inputs हैं: free text, **city**, **specialization**, **language**।

### Request

```text
GET /api/doctors/doctors?page=1&limit=15&search=cardio&city=pune&specialization=&language=hindi
```

### Server query (`getDoctors`)

| Input | MongoDB filter |
|---|---|
| `search` | `fullname`, `description`, `specialization`, `doctorate`, `certification` पर case-insensitive `$regex` का `$or` |
| `city` | `city: { $regex, $options: "i" }` |
| `specialization` | `specialization: { $regex, $options: "i" }` |
| `language` | `languagesSpoken: { $regex, $options: "i" }` |
| `page`, `limit` | `.skip((page - 1) * limit).limit(limit)` और `totalPages` के लिए `countDocuments` |

सभी filters AND होते हैं। Array field पर regex तब match होता है जब **कोई भी** element match करे, इसलिए `language=hin` उन doctors को ढूँढता है जो दूसरी भाषाओं के साथ Hindi बोलते हैं।

### Infinite scroll
किसी filter के बदलने पर page 1 पर reset होता है। आख़िरी card viewport में आने पर `IntersectionObserver` `page` बढ़ाता है; `page === totalPages` होने तक अगले 15 doctors जुड़ते जाते हैं। दो loaders state दिखाते हैं: page 1 के लिए full-page skeleton और बाद के pages के लिए नीचे spinner।

### समस्याएँ और fixes

| समस्या | असर | Fix |
|---|---|---|
| User input सीधे `$regex` में जाता है | `.*(a+)+$` जैसा input query को बहुत धीमा कर सकता है (ReDoS); `(` error फेंकता है | Regex metacharacters escape करें, या `text` index इस्तेमाल करें |
| `doctorate` अब मौजूद नहीं (नाम `degrees` हुआ) | Degree search चुपचाप चूकती है | `degrees` खोजें |
| हर keystroke पर request | Load + out-of-order नतीजे | 300 ms debounce + `AbortController` |
| पूरे documents लौटते हैं | हर doctor के password hashes और refresh tokens public | `.select("fullname specialization city fee ratings languagesSpoken photo")` |
| `skip` pagination | गहराई के साथ धीमा; data बदलने पर rows खिसकती हैं | `_id` पर cursor |

## Doctor profile (`#/doctors-page/:id`)

Parallel में load होता है: `GET /api/doctors/doctors/:id` (`stories` populated के साथ) और `GET /api/stories/doctor/:id`। Tabs में about, experience, fees, भाषाएँ, slots (calendar + slot grid, देखें [Appointment booking](APPOINTMENT_BOOKING.md)) और stories दिखते हैं।

## Patient stories

Story एक छोटा review है: `visitedFor`, `recommended` (हाँ/नहीं) और free text।

### नियम (`submitStory` में)
1. Patient का इस doctor के साथ एक **accepted** appointment होना चाहिए जिसकी तारीख़ बीत चुकी हो, या आज हो और `endTime` निकल चुका हो।
2. हर patient की हर doctor पर सिर्फ़ **एक** story।
3. सफल होने पर story id `Doctors.stories` में push होता है।

`GET /api/stories/doctor/:doctorId` stories नए पहले लौटाता है, author के `fullname` और इंसानी `timeAgo` ("2 days ago", `moment` से) के साथ।

### ज्ञात समस्याएँ

| समस्या | असर | Fix |
|---|---|---|
| `now` module load पर एक बार निकलता है | "पिछली visit" deploy के समय से आँकी जाती है; restart तक नई visits कभी योग्य नहीं होतीं | Handler के अंदर निकालें |
| Date की तुलना `"YYYY-MM-DD"` string से | Mongoose उसे cast करता है, पर `endTime < currentTime` जमी घड़ी की strings की तुलना करता है | पूरे instants (`startsAt`, `endsAt`) store करें |
| `handleSubmitStory` `visitedFor: RequestingFor` (undefined) भेजता है | हर submit browser में error फेंकता है और "Something went wrong" दिखाता है | `visitedFor` भेजें |
| One-story नियम check-then-insert है | दो तेज़ submits दो stories बना सकते हैं | Unique index `{ user, doctor }` |
| `ratings` एक stored number है जिसे कोई update नहीं करता | Profile 0 stars दिखाता है | `recommended` के हिस्से से निकालें, या stories में star rating जोड़ें |
