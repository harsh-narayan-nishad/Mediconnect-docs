# Express backend

**DBMS · Express backend।** Mediconnect अपना data Mongoose के ज़रिए MongoDB में कैसे store करता है: चार collections, वे एक-दूसरे को कैसे refer करती हैं, कौन-सी queries चलती हैं, और integrity कहाँ guaranteed है (और कहाँ नहीं)।

## Collections

```mermaid
erDiagram
  USERS ||--o{ APPOINTMENTS : books
  DOCTORS ||--o{ APPOINTMENTS : receives
  USERS ||--o{ STORIES : writes
  DOCTORS ||--o{ STORIES : "is reviewed in"
  USERS {
    ObjectId _id
    string fullname
    string email "unique"
    string password "bcrypt hash"
    date DOB
    string gender "male|female|other"
    array documents "file, author, access[doctor, accessExpiry]"
    array appointments "ObjectId[] (duplicated)"
    string refreshToken
  }
  DOCTORS {
    ObjectId _id
    string fullname
    string email "unique"
    array specialization
    string city
    array languagesSpoken
    number fee
    array availability "day, timeRanges[start,end], slotInterval"
    array appointments "ObjectId[] (duplicated)"
    array stories "ObjectId[]"
    boolean concent
  }
  APPOINTMENTS {
    ObjectId user
    ObjectId doctor
    date date
    string startTime "HH:MM"
    string endTime "HH:MM"
    string status "pending|accepted|denied|completed"
    string reason
  }
  STORIES {
    ObjectId user
    ObjectId doctor
    string visitedFor
    boolean recommended
    string story
  }
```

## Embed या reference? जो choices की गईं

| Data | Choice | क्यों | कीमत |
|---|---|---|---|
| Doctor availability | `Doctors` में embedded array | हमेशा doctor के साथ पढ़ी जाती है; छोटी और सीमित (7 दिन)। | एक दिन बदलने पर पूरी array दोबारा लिखी जाती है। |
| Patient documents + access list | `Users` में embedded | एक read से patient का पूरा record मिलता है। | असीमित बढ़त; "doctor X के साथ shared documents" को index नहीं कर सकते। |
| Appointments | अपनी collection, referenced | Doctor, user, date से query होते हैं; तेज़ी से बढ़ते हैं। | Indexes चाहिए; `populate` एक query का खर्च है। |
| `Users.appointments`, `Doctors.appointments` | Duplicate id arrays | `populate('appointments')` की सुविधा। | हर booking पर तीन writes जो आपस में असहमत हो सकते हैं; `Appointments` collection पहले से ये queries का जवाब देती है। |

## जो queries मायने रखती हैं

| Query | Code | ज़रूरी index |
|---|---|---|
| एक दिन के slots | `Appointment.find({ doctor, date, status: "accepted" })` | `{ doctor: 1, date: 1, status: 1 }` |
| मेरे appointments | `Appointment.find({ user })` | `{ user: 1, date: -1 }` |
| Doctor का inbox | `Appointment.find({ doctor })` | `{ doctor: 1, status: 1, date: 1 }` |
| किसी doctor की stories | `Stories.find({ doctor }).sort({ submittedAt: -1 })` | `{ doctor: 1, submittedAt: -1 }` |
| Search | 5 fields पर case-insensitive `$regex` का `$or` + `skip/limit` | `^` anchor के बिना regex B-tree index इस्तेमाल नहीं कर सकता: यह collection scan है। `text` index या Atlas Search इस्तेमाल करें। |

आज सिर्फ़ `email` पर index है (`unique: true` से)। कुछ हज़ार rows पर यह दिखता नहीं; दस लाख appointments पर slot query scan बन जाती है।

## Integrity: database क्या guarantee करता है बनाम code क्या उम्मीद करता है

| नियम | कौन लागू करता है | Concurrency में सुरक्षित? |
|---|---|---|
| हर email पर एक account | Unique index | हाँ |
| `status` 4 values में से एक | Schema `enum` | हाँ (`save` पर; `runValidators` के बिना `updateOne` पर नहीं) |
| हर slot पर एक accepted booking | Code: पहले read फिर insert | **नहीं** — `status: "accepted"` वाली rows पर `{doctor, date, startTime}` का partial unique index जोड़ें |
| हर patient की हर doctor पर एक story | Code: `findOne` फिर insert | **नहीं** — `{ user: 1, doctor: 1 }` पर unique index जोड़ें |
| Story सिर्फ़ पिछली accepted visit के बाद | Code (जमी हुई घड़ी के साथ) | Logic bug, देखें [Challenges](../../05-challenges.md) |

## Transactions

Booking पहले `appointment.save()`, फिर `User.findByIdAndUpdate($push)`, फिर `Doctor.findByIdAndUpdate($push)` करती है। पहले write के बाद process मर जाए, तो appointment मौजूद है पर कोई array उसे list नहीं करती। दो fixes:

1. तीनों writes को **multi-document transaction** (`session.withTransaction`) में लपेटें, Atlas replica sets पर supported।
2. बेहतर: **duplicate arrays हटा दें** और हमेशा `Appointments` को `user` या `doctor` से query करें। एक write, sync रखने को कुछ नहीं।

## Normalisation notes

- `Doctors.subspecialization` `[{ type: [String] }]` के रूप में declared है, यानी arrays की array; लगभग निश्चित रूप से `[String]` होना था।
- `Users.age` store भी होता है **और** `getUserProfile` में `DOB` से निकाला भी जाता है। Stored age हर जन्मदिन पर पुरानी हो जाती है; सिर्फ़ derive करें।
- `Users.documents[].access[].accessExpiry` का `default: 10` है, जो 1970-01-01 बन जाता है। Comment कहता है "null means no expiry"; default `null` होना चाहिए।
