# बुकिंग इंजन — engineering overview

Mediconnect का वह हिस्सा जो doctor के weekly hours को bookable slots में बदलता है और पक्का करता है कि ==हर slot ठीक एक patient को मिले==। Code में छोटा (एक utility, एक controller), नतीजों में बड़ा: यहाँ गलत जवाब का मतलब है एक कमरे में दो patients या ख़ाली clinic।

यह folder बताता है कि **यह आज कैसे काम करता है, कहाँ गलत है, और इसे सही कैसे बनाएँ**, ऐसे लिखा जैसे backend या system-design interview में इसका बचाव करेंगे।

## Documents

- [Requirements और model](01-requirements-and-model.md) — engine को क्या guarantee करना है, किस data पर चलता है, state machine
- [Slot generation](02-slot-generation.md) — `{ day, timeRanges, slotInterval }` से `["09:00", "09:30", …]` तक, time zones, edge cases
- [Concurrency और double-booking](03-concurrency-and-double-booking.md) — race, तीन fixes की तुलना, चुना गया fix
- [Security, reliability और interview playbook](04-security-reliability-interview.md) — abuse cases, failure modes, संभावित सवाल

## समस्या एक paragraph में

एक doctor "सोमवार 9–1 और 5–8, 30-मिनट slots" काम करता है। Patients तारीख़ चुनते हैं, देखते हैं कौन-से आधे घंटे ख़ाली हैं, और एक माँगते हैं; doctor confirm करता है। कई patients एक ही समय एक ही सोमवार देख सकते हैं। Engine को availability तेज़ी से दिखानी है, एक slot पर कभी दो लोगों को confirm नहीं करना है, retries और crashes में टिके रहना है, और Pune के उस doctor के लिए सही दिन निकालना है जिसका server UTC में चलता है।

## Architecture एक नज़र में

```mermaid
flowchart TB
  S["GET /api/appointments/slots"] --> GS["getAvailableSlots"]
  R["POST /api/appointments/request"] --> RA["requestAppointment"]
  P["PATCH /api/appointments/respond"] --> RS["respondToAppointment"]
  GS --> AV["Doctor.availability<br/>weekly pattern"]
  GS --> AF["Appointment.find<br/>accepted, date"]
  AV --> GEN["utils/slotGenerator<br/>generateTimeSlots"]
  AF --> GEN
  RA --> VI["validate + insert pending<br/>$push Users / Doctors"]
  VI --> AM["addMinutesToTime(start, interval)"]
  RS --> OC["ownership + state check<br/>status = accepted / denied"]
  OC --> NL["no slot lock today"]
```

## याद रखने लायक संख्याएँ

| मात्रा | Value |
|---|---|
| Slot interval | हर दिन का, doctor तय करता है (15, 30 …) |
| 30 min पर 9–13 range में slots | 8 |
| आज book करने के round trips | 3 reads + 3 writes |
| आज double-booking के ख़िलाफ़ guarantee | कोई नहीं (code check) |
| Fix के साथ guarantee | unique index (database-enforced) |
