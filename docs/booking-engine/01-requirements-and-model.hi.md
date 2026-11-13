# Requirements और model

Booking engine को क्या करना है, किस data पर काम करता है, और वह state machine जिसका हर appointment पालन करता है।

## Functional requirements

1. Doctor हर weekday की availability तय करता है: एक या ज़्यादा time ranges और slot की लंबाई।
2. किसी भी आने वाली तारीख़ के लिए patient उस दिन का हर slot available, booked या mine mark हुआ देखता है।
3. Patient visit के कारण के साथ एक slot request करता है।
4. Doctor accept या (कारण के साथ) deny करता है; patient नतीजा देखता है।
5. बाद में: कोई भी पक्ष cancel करे; doctor visit को completed या no-show mark करे।

## Invariants (हमेशा सच रहने चाहिए)

| # | Invariant | आज |
|---|---|---|
| I1 | हर (doctor, date, startTime) पर अधिकतम एक **accepted** appointment | Code check — concurrency में टूट सकता है |
| I2 | Appointment का `startTime` generated slots में से एक हो | जाँचा नहीं जाता |
| I3 | बीते समय में कुछ book न हो | जाँचा जाता है (server date) |
| I4 | सिर्फ़ appointment का doctor उसका status बदले | जाँचा जाता है |
| I5 | Status सिर्फ़ allowed transitions पर चले | आंशिक (`pending` check; एक साथ दो जवाब दोनों पार हो सकते हैं) |
| I6 | हर slot पर patient की अधिकतम एक live request | सिर्फ़ ठीक `{date, startTime, endTime, pending}` match पर जाँचा जाता है |

## Non-functional requirements

- **Read latency:** slot list < 200 ms p95 (हर date click पर fetch होती है)।
- **Concurrency में correctness:** कितनी भी एक साथ requests हों, I1 बना रहे।
- **Idempotency:** retry हुई request (अस्थिर mobile network) कभी दूसरा appointment न बनाए।
- **Time-zone correctness:** slot का मतलब doctor, patient और server के लिए एक ही instant हो।

## Data model

```js title="models/Appointments.js" principle="One document per request; status is the state machine"
{
  user:        ObjectId /* Users */,  doctor: ObjectId /* Doctors */,
  visitingFor: String,
  date:        Date,          // UTC midnight of the chosen day
  startTime:   "HH:MM",       // e.g. "10:30"
  endTime:     "HH:MM",       // startTime + slotInterval
  status:      "pending" | "accepted" | "denied" | "completed",
  reason:      String,        // why it was denied
  createdAt, updatedAt        // timestamps: true
}
```

```js title="models/Doctors.js (availability)"
availability: [{
  day: "Monday",
  timeRanges: [{ startTime: "09:00", endTime: "13:00" }],
  slotInterval: 30            // minutes
}]
```

## State machine

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> accepted: doctor accepts (slot free)
  pending --> denied: doctor denies / another request accepted
  pending --> cancelled: patient cancels
  accepted --> cancelled: either side cancels (before start)
  accepted --> completed: visit done
  accepted --> no_show: patient absent
  denied --> [*]
  cancelled --> [*]
  completed --> [*]
  no_show --> [*]
```

आज सिर्फ़ `pending → accepted | denied` मौजूद है। `cancelled` और `no_show` प्रस्तावित हैं; `completed` enum में है पर कभी set नहीं होता।

### Transition table (प्रस्तावित)

| From | Event | To | कौन | Guard |
|---|---|---|---|---|
| pending | accept | accepted | doctor | कोई और accepted appointment slot पर नहीं |
| pending | deny | denied | doctor | — |
| pending | cancel | cancelled | patient | — |
| accepted | cancel | cancelled | patient या doctor | now < start − 2 h (policy) |
| accepted | complete | completed | doctor या job | now > end |
| accepted | no-show | no_show | doctor | now > start + 15 min |

हर transition एक atomic `findOneAndUpdate({ _id, status: from }, { $set: { status: to } })` है। अगर यह `null` लौटाए, तो किसी और ने appointment पहले बदल दिया: `409 Conflict` जवाब दें।
