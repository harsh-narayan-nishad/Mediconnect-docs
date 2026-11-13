# Concurrency और double-booking

Mediconnect की सबसे अहम correctness समस्या: दो patients को एक ही slot मिल सकता है। यह page race को सटीक दिखाता है, तीन fixes की तुलना करता है, और implementation देता है।

## Race

`requestAppointment` (और, सिद्धांत में, request accept करना) `await`s के पार एक **check-then-act** क्रम है:

```mermaid
sequenceDiagram
  participant A as Patient A
  participant DB as MongoDB
  participant B as Patient B
  A->>DB: t1 find accepted for (doc, 20 Nov)
  DB-->>A: [] slot looks free
  B->>DB: t2 find accepted for (doc, 20 Nov)
  DB-->>B: [] slot looks free
  A->>DB: t3 10:30 not booked, insert
  B->>DB: t4 10:30 not booked, insert
  Note over A,B: Both inserts succeed
```

दोनों inserts सफल होते हैं। आज दोनों `pending` हैं, इसलिए doctor दो requests देखता है — design से स्वीकार्य। असली नुकसान **accept** पर है: `respondToAppointment` कभी नहीं जाँचता कि उस slot का कोई और appointment पहले से accepted है या नहीं। A और B दोनों को accept करना एक-एक click है।

```js title="controllers/appointmentsController.js — respondToAppointment (condensed)" principle="No slot check at accept time"
if (appointment.status !== 'pending') return res.status(400)...;
if (status === 'accepted') {
  appointment.status = 'accepted';
  // tries to mark availability.$.booked, but the schema has no availability.startTime → matches nothing
  await Doctor.updateOne({ _id: doctorId, 'availability.startTime': appointment.startTime, ... }, { $set: { 'availability.$.booked': true } });
}
await appointment.save();
```

## तीन fixes की तुलना

| तरीका | कैसे | फ़ायदे | नुकसान |
|---|---|---|---|
| **A. Accepted slots पर unique index** | `status: "accepted"` पर partial unique index `{doctor, date, startTime}`; `updateOne({ _id, status: "pending" }, { status: "accepted" })` से accept | Database-enforced; एक round trip; extra infra नहीं | `E11000` की error handling; instants या consistent strings चाहिए |
| B. Slot documents + atomic claim | `Slots` collection, हर (doctor, startsAt) का एक document; `findOneAndUpdate({ _id, holder: null }, { holder: apptId })` से claim | साफ़, holds और capacity > 1 model कर सकता है | Slots पहले से बनाने या lazily upsert करने पड़ते हैं; sync रखने को एक और collection |
| C. Distributed lock (Redis `SET NX PX`) | Check + insert के चारों ओर `slot:doc:startsAt` lock key | किसी भी store पर चलता है | Locks expire होते हैं; सुरक्षा के लिए फिर भी DB guarantee चाहिए; नया infra |

**चुना गया: A**, और B का "short hold" विचार बाद में सिर्फ़ UX के लिए Redis से (ताकि form भरते समय slot ग़ायब न हो), correctness के लिए कभी नहीं।

## Implementation

```js title="models/Appointments.js (add)" principle="Let the database refuse the second booking"
appointmentSchema.index(
  { doctor: 1, date: 1, startTime: 1 },
  { unique: true, partialFilterExpression: { status: "accepted" } }
);
```

```js title="controllers/appointmentsController.js — accept (proposed)" principle="Atomic transition + unique index = no double booking"
export async function acceptAppointment(req, res) {
  try {
    const appt = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctor: req.user.id, status: "pending" }, // guard: mine and still pending
      { $set: { status: "accepted" } },
      { new: true }
    );
    if (!appt) return res.status(409).json({ error: { code: "NOT_PENDING", message: "Already handled." } });

    // other requests for the same slot can no longer be accepted: deny them now
    await Appointment.updateMany(
      { doctor: appt.doctor, date: appt.date, startTime: appt.startTime, status: "pending", _id: { $ne: appt._id } },
      { $set: { status: "denied", reason: "Slot was given to another patient." } }
    );
    return res.json(appt);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: { code: "SLOT_TAKEN", message: "This slot is already booked." } });
    throw e;
  }
}
```

यह सही क्यों है: unique index "एक slot पर दो accepted appointments" को **असंभव state** बना देता है। Timing जो भी हो, उसे बनाने वाला दूसरा `findOneAndUpdate` `E11000` से fail होता है और caller को `409` मिलता है। `status: "pending"` guard transition को idempotent बनाता है: double click एक बार accept करता है और दूसरी बार `409` देता है।

## Requests: validation और idempotency

- Insert से पहले `startTime` को `slotsFor(date, availability, zone, now)` से validate करें।
- `POST /appointments` पर `Idempotency-Key` header स्वीकार करें; उसे unique index `{ user: 1, idempotencyKey: 1 }` के साथ appointment पर store करें। Retry दूसरी request बनाने की जगह पहला नतीजा लौटाता है।
- Duplicate-pending check को `status: "pending"` पर unique partial index `{ user, doctor, date, startTime }` से बदलें।

## दोहराए arrays

Booking `Users.appointments` और `Doctors.appointments` में `$push` भी करती है। Writes के बीच process मरे तो इन arrays से एक id छूट जाता है। या तो तीनों को `session.withTransaction()` में लपेटें, या बेहतर, arrays हटाकर indexes के साथ `Appointment.find({ user })` / `({ doctor })` query करें।

## साबित करना

```js title="test/booking.race.test.js (proposed)" principle="Fire concurrently, assert exactly one winner"
const results = await Promise.allSettled(pendingIds.map(id => accept(doctorToken, id)));
const ok = results.filter(r => r.status === "fulfilled" && r.value.status === 200);
expect(ok).toHaveLength(1);
expect(await Appointment.countDocuments({ doctor, date, startTime, status: "accepted" })).toBe(1);
```

इसे असली MongoDB (जैसे replica set वाला `mongodb-memory-server`) पर 20–50 parallel calls के साथ चलाएँ; index के बिना test कभी-कभी fail होता है, index के साथ हर बार pass होता है।
