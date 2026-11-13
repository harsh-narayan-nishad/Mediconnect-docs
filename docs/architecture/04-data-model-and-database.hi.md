# Data model और database

Architect की नज़र से MongoDB data model: aggregates, access patterns, indexes और ऐसे model की ओर migration जो अपने नियमों की खुद गारंटी दे। Syllabus page [DBMS · Express backend](../syllabus/04-core-cse/dbms/02-express-backend.md) में पूरी field list और ER diagram है।

## Aggregates

| Aggregate | Root | Embedded (अपना) | References |
|---|---|---|---|
| Patient | `Users` | documents → access entries | appointments (ids) |
| Doctor | `Doctors` | availability → time ranges | appointments (ids), stories (ids), sharedDocuments (ids) |
| Appointment | `Appointments` | — | user, doctor |
| Story | `Stories` | — | user, doctor |

Aggregate वह है जिसे एक write atomically बदले। MongoDB atomicity **हर document पर** guarantee करता है, इसलिए एक aggregate के अंदर की हर चीज़ सुरक्षित है; aggregates के पार की कोई चीज़ (booking तीन writes करती है) transaction के बिना सुरक्षित नहीं।

## Access patterns → indexes

| Access pattern | आवृत्ति | Index |
|---|---|---|
| Text + city + specialization + language से doctor search | बहुत ज़्यादा | name, description, specialization, degrees पर Atlas Search index; या `text` index + `{ city: 1, specialization: 1 }` |
| Slots: doctor + date के accepted appointments | ज़्यादा | `{ doctor: 1, date: 1, status: 1 }` |
| **Double booking नहीं** | हर accept | `status: "accepted"` पर partial unique `{ doctor: 1, date: 1, startTime: 1 }` |
| Patient के appointments, नए पहले | मध्यम | `{ user: 1, createdAt: -1 }` |
| Doctor की pending requests | मध्यम | `{ doctor: 1, status: 1, date: 1 }` |
| Doctor की stories, नए पहले | मध्यम | `{ doctor: 1, submittedAt: -1 }` |
| **हर patient की हर doctor पर एक story** | हर submit | Unique `{ user: 1, doctor: 1 }` |
| Email से login | मध्यम | Unique `{ email: 1 }` (मौजूद) |

## Target model बदलाव

1. **Appointments को instants मिलें।** Display strings के साथ `startsAt` और `endsAt` (UTC `Date`) जोड़ें। Range queries ("आज", "पिछली visits") सरल और time-zone सुरक्षित बनती हैं।
2. **Records अपनी collection में जाएँ।** `Records { patient, file (private id), author, createdAt }` और `RecordAccess { record, doctor, expiresAt, grantedAt }`, `{ doctor: 1, expiresAt: 1 }` पर indexes के साथ। "मेरे साथ shared" एक indexed query बनती है, और TTL index expired grants हटा सकता है।
3. **दोहराए arrays हटाएँ।** `Users.appointments`, `Doctors.appointments`, `Doctors.stories` हटाकर field से query करें।
4. **Base account schema.** `fullname`, `email`, `password`, `refreshToken` के लिए shared plugin, ऐसे `toJSON` के साथ जो secrets हटाए।
5. **Doctor time zone.** Slot generation के लिए `Doctors.timeZone = "Asia/Kolkata"`।

## Migration plan (zero downtime)

| Step | बदलाव | क्यों सुरक्षित |
|---|---|---|
| 1 | नए indexes background में बनाएँ (`createIndex`) | Reads/writes चलते रहते हैं |
| 2 | Unique index से पहले मौजूदा duplicate accepted bookings ढूँढकर सुलझाएँ | वरना index build fail होगा |
| 3 | नए appointments पर `startsAt`/`endsAt` dual-write; पुरानों को script से backfill | पुराने readers अभी strings इस्तेमाल करते हैं |
| 4 | Readers को instants पर ले जाएँ | दोनों fields मौजूद हैं |
| 5 | `Records` / `RecordAccess` बनाएँ; embedded documents copy करें; dual-write | पुराना UI अभी embedded पढ़ता है |
| 6 | Readers बदलें; embedded लिखना बंद; बाद में हटाएँ | Rollback = readers वापस बदलें |

## Consistency और backups

- Bookings और grants के लिए **majority write concern** इस्तेमाल करें ताकि acknowledged write primary failover में बचा रहे।
- असली records आने पर Atlas continuous backup (point-in-time) चालू करें; हर तिमाही staging cluster में restore जाँचें।
- Medical data retention: records तब तक रखें जब तक क़ानून और patient चाहें; request पर deletion (DPDP) को file के hard delete और audit log में tombstone के रूप में लागू करें।
