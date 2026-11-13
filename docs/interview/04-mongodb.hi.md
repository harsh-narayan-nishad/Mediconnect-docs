# 04 · MongoDB और Mongoose

Database सवाल, Mediconnect data model (`Users`, `Doctors`, `Appointments`, `Stories`) के साथ जवाब।

## Modelling

| सवाल | जवाब | Mediconnect में |
|---|---|---|
| Embed या reference? | जो साथ पढ़ा जाए और सीमित हो उसे embed करें; जो बढ़े या अलग query हो उसे reference करें। | Availability Doctors में embedded; Appointments referenced। |
| बड़ी embedded arrays के नुकसान? | 16 MB document सीमा, पूरी array दोबारा लिखना, cross-document queries के लिए कुशल index नहीं। | Access lists के साथ `Users.documents`। |
| `populate` क्या है? | Mongoose feature जो ids को documents से बदलने के लिए दूसरी query चलाता है। | `Appointment.find({ user }).populate('doctor', 'fullname specialization')`। |
| `lean()`? | Mongoose documents की जगह सादे objects लौटाता है: तेज़, कम memory, methods नहीं। | Search नतीजे `lean()` होने चाहिए। |
| Schema validation? | Types, `required`, `enum`, `min/max`, `unique` (एक index, validator नहीं)। | `status` enum; `ratings` 0–5; `unique` email। |

## Indexes

- **B-tree indexes** indexed fields के prefix पर equality, range और sort serve करते हैं: `{ doctor: 1, date: 1, status: 1 }` "इस doctor के इस तारीख़ के accepted appointments" serve करता है।
- **ESR नियम:** पहले **E**quality fields, फिर **S**ort, फिर **R**ange।
- **Partial indexes** सिर्फ़ मेल खाने वाले documents index करते हैं; `unique` के साथ वे "हर slot पर एक accepted booking" लागू करते हैं, कई pending allow करते हुए।
- Free-text doctor search के लिए **Text / Atlas Search**; unanchored `$regex` सामान्य index इस्तेमाल नहीं कर सकता।
- `explain("executionStats")` से जाँचें: `IXSCAN` अच्छा, बड़ी collection पर `COLLSCAN` बुरा।

## Consistency

| सवाल | जवाब |
|---|---|
| क्या single-document writes atomic हैं? | हाँ, embedded arrays के updates समेत। |
| Multi-document? | Replica set पर transaction (`session.withTransaction`) इस्तेमाल करें; या ऐसा design करें कि एक write काफ़ी हो। |
| Condition वाला `findOneAndUpdate` क्या देता है? | Atomic compare-and-set: `{ _id, status: "pending" }` → `accepted` ठीक एक caller के लिए सफल होता है। |
| Write concern? | Bookings के लिए `w: "majority"` ताकि acknowledged write failover में बचा रहे। |

## Aggregation उदाहरण

```js title="Doctor stats" principle="Aggregation instead of N queries"
Appointment.aggregate([
  { $match: { doctor: doctorId, date: { $gte: monthStart, $lt: monthEnd } } },
  { $group: { _id: "$status", count: { $sum: 1 } } }
]);
```

```js title="Recommendation share from stories"
Stories.aggregate([
  { $match: { doctor: doctorId } },
  { $group: { _id: null, total: { $sum: 1 }, yes: { $sum: { $cond: ["$recommended", 1, 0] } } } },
  { $project: { _id: 0, total: 1, recommendedPct: { $multiply: [{ $divide: ["$yes", "$total"] }, 100] } } }
]);
```

ये doctor dashboard के sample charts को असली data से बदल देंगे।

## अपेक्षित सवाल

1. *MongoDB में double booking कैसे रोकें?* — Partial unique index + conditional atomic update; देखें [Concurrency और double-booking](../booking-engine/03-concurrency-and-double-booking.md)।
2. *बड़े पैमाने पर doctor list को paginate कैसे करेंगे?* — `_id` (या sort key) पर cursor: `find({ _id: { $gt: lastId } }).limit(15)`, `skip` नहीं।
3. *"Doctor X के साथ shared documents" तेज़ lookup के लिए कैसे store करेंगे?* — `{ doctor, expiresAt }` से indexed अलग `RecordAccess` collection।
4. *Appointments की sharding key?* — `{ doctor: "hashed" }` (या `{ doctor: 1, date: 1 }`): queries doctor-wise हैं, और unique index में shard key prefix शामिल है।
