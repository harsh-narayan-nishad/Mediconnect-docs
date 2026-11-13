# Appointment booking

Booking का पूरा flow: doctor की weekly availability slots कैसे बनती है, patient एक slot कैसे request करता है, doctor कैसे जवाब देता है, और appointment किन states से गुज़रता है। Engineering की गहराई [Booking engine](booking-engine/README.md) में है।

## 1. Doctor availability publish करता है

Doctor document पर stored:

```json title="Doctors.availability" principle="Weekly pattern, not concrete dates"
[
  { "day": "Monday",    "timeRanges": [{ "startTime": "09:00", "endTime": "13:00" }, { "startTime": "17:00", "endTime": "20:00" }], "slotInterval": 30 },
  { "day": "Wednesday", "timeRanges": [{ "startTime": "10:00", "endTime": "14:00" }], "slotInterval": 15 }
]
```

Routes: `POST`, `PUT`, `DELETE /api/doctor/dashboard/availability` (सिर्फ़ doctor) और `GET /api/doctor/dashboard/:id/availability` (public)।

## 2. Patient तारीख़ चुनता है और slots देखता है

तारीख़ बदलते ही `DoctorsProfile.jsx` `GET /api/appointments/slots?doctorId=…&date=YYYY-MM-DD` बुलाता है। API:

1. पिछली तारीख़ के लिए `[]` लौटाती है।
2. `availability` में उस weekday (`"Monday"`) की entry खोजती है; न मिले → `[]`।
3. उस doctor और तारीख़ के **accepted** appointments को `startTime → userId` map में load करती है।
4. हर time range को `generateTimeSlots(start, end, interval)` से फैलाती है → `["09:00", "09:30", …, "12:30"]`।
5. हर slot को `available`, `booked`, या `mine` (caller ने booked किया, अगर valid token भेजा गया) mark करती है।

## 3. Patient slot request करता है

`{ doctorId, date, startTime, visitingFor }` के साथ `POST /api/appointments/request`। API `endTime = startTime + slotInterval` निकालती है, पिछली तारीख़ें, availability-रहित दिन, किसी और के लिए पहले से **accepted** slot, और उसी patient की एक जैसी **pending** request reject करती है। वरना एक `pending` appointment save करती है और उसका id `Users.appointments` और `Doctors.appointments` दोनों में push करती है।

## 4. Doctor जवाब देता है

`{ appointmentId, status, reason }` के साथ `PATCH /api/appointments/respond`। सिर्फ़ appointment का अपना doctor जवाब दे सकता है, और सिर्फ़ `pending` रहते हुए। `denied` `reason` store करता है।

> Doctor app अभी यह route नहीं बुलाता; जवाब देना आज सिर्फ़ API से होता है।

## State machine

```mermaid
stateDiagram-v2
  [*] --> pending: patient requests
  pending --> accepted: doctor accepts
  pending --> denied: doctor denies (reason)
  accepted --> completed: visit happens (not automated yet)
  denied --> [*]
  completed --> [*]
```

`completed` schema के enum में है, पर कोई उसे set नहीं करता। इसलिए story feature "accepted और बीते समय में" को पूरी हुई visit मानता है।

## 5. Patient उसे track करता है

Dashboard का **Appointments** tab `GET /api/user/dashboard/appointments` बुलाता है और doctor का नाम, तारीख़, `"10:00 - 10:30"`, visit का कारण और status, नए पहले, दिखाता है।

## नियम एक नज़र में

| नियम | कहाँ | Guaranteed? |
|---|---|---|
| बीते समय में booking नहीं | `requestAppointment`, `getAvailableSlots` | हाँ (server date) |
| Slot availability में होना चाहिए | **जाँचा नहीं जाता**: दिन में availability हो तो कोई भी `startTime` स्वीकार | नहीं |
| हर slot पर एक accepted booking | Insert से पहले code check | नहीं (race) |
| हर slot पर कई pending requests | Design से allowed: doctor चुनता है | — |
| सिर्फ़ doctor जवाब देता है | Ownership check | हाँ |
| जवाब सिर्फ़ एक बार | `status !== "pending"` check | ज़्यादातर (एक साथ दो जवाब दोनों पार हो सकते हैं) |

## प्राथमिकता के क्रम में सुधार

1. `startTime` को generated slots से validate करें।
2. Accepted `{doctor, date, startTime}` पर partial unique index; atomic `findOneAndUpdate({ _id, status: "pending" })` से accept।
3. एक request accept होने पर उसी slot की बाकी pending requests अपने-आप deny करें।
4. Patient को cancel करने दें; doctor को `completed` mark करने दें (या रात का job करे)।
5. Doctor app के "Recent appointments" को Accept / Deny buttons के साथ `GET /api/appointments/doctor` से जोड़ें।
