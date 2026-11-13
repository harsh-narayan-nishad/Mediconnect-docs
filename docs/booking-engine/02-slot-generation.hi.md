# Slot generation

Weekly pattern किसी एक तारीख़ के उन slots में कैसे बदलता है जो patient देखता है, यह करने वाला code, और काटने वाले edge cases।

## आज का algorithm

```js title="utils/slotGenerator.js" principle="Step a clock from start to end"
export const generateTimeSlots = (start, end, interval) => {
  const [startHour, startMin] = start.split(':').map(Number);
  const [endHour, endMin] = end.split(':').map(Number);
  const slots = [];
  const startDate = new Date(); startDate.setHours(startHour, startMin, 0, 0);
  const endDate = new Date();   endDate.setHours(endHour, endMin, 0, 0);
  while (startDate < endDate) {
    slots.push(`${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}`);
    startDate.setMinutes(startDate.getMinutes() + interval);
  }
  return slots;
};
```

फिर `getAvailableSlots`:

1. `selectedDay = new Date(date).toLocaleString("en-US", { weekday: "long" })`।
2. `availability.find(a => a.day === selectedDay)` खोजता है।
3. हर `timeRange` के लिए उस दिन के `slotInterval` से slots बनाता है।
4. `(doctor, date)` के accepted appointments देखकर slots को `booked` / `mine` / `available` mark करता है।

**Complexity:** S slots और A accepted appointments के लिए O(S + A), lookup के लिए hash map के साथ। एक दिन में अधिकतम कुछ दर्जन slots होते हैं, इसलिए यह कभी bottleneck नहीं; database round trips हैं।

## Edge cases

| Case | आज का व्यवहार | सही व्यवहार |
|---|---|---|
| Range interval से विभाज्य नहीं (09:00–10:10, 30 min) | Slots 09:00, 09:30, 10:00 — आख़िरी 10:30 पर ख़त्म, range के बाद | Slot तभी दें जब `slotStart + interval ≤ end` |
| `slotInterval` ग़ायब या 0 | ग़ायब: एक slot, फिर date invalid होकर loop रुक जाता है। `0`: घड़ी कभी आगे नहीं बढ़ती — **infinite loop** जो API को जमा देता है | Availability save होते समय `interval ≥ 5` validate करें |
| `end ≤ start` (typo "13:00"–"09:00") | ख़ाली list | Save पर reject |
| Overlapping ranges (09–12 और 11–13) | 11:00, 11:30 दोहराए | Save पर ranges merge करें, या de-duplicate |
| "Monday" की दो entries | सिर्फ़ पहली इस्तेमाल (`find`) | हर दिन की एक entry; ranges उसके अंदर |
| आज का slot जो शुरू हो चुका | Available दिखता है | start ≤ now (+ lead time) वाले slots छिपाएँ |
| DST वाला दिन (DST वाले zones में) | `setMinutes` server local time इस्तेमाल करता है; slot ग़ायब या दोहराया जा सकता है | Date library से doctor के zone में बनाएँ |
| Date string "2026-11-20" | UTC midnight के रूप में parse; weekday **server** के zone में | Date को **doctor** के zone में समझें |

### Time-zone का जाल, ठोस रूप में
`new Date("2026-11-16")` सोमवार 00:00 UTC है। Render (UTC) पर weekday "Monday" है — सही। `America/New_York` वाले server पर वही instant रविवार 19:00 है, इसलिए सोमवार की booking **रविवार** की availability देखेगी। Engine सिर्फ़ इस संयोग से सही है कि वह कहाँ चलता है।

## प्रस्तावित generator

```js title="utils/slots.js (proposed)" principle="Pure, zone-aware, validated"
import { DateTime, Interval } from "luxon";

/** All slot start instants for `date` (YYYY-MM-DD) in the doctor's time zone. Pure: no DB, no clock. */
export function slotsFor(date, availability, zone, now) {
  const day = DateTime.fromISO(date, { zone });
  const rule = availability.find(a => a.day === day.weekdayLong);
  if (!rule || !(rule.slotInterval >= 5)) return [];
  const out = [];
  for (const r of rule.timeRanges) {
    const start = DateTime.fromISO(`${date}T${r.startTime}`, { zone });
    const end = DateTime.fromISO(`${date}T${r.endTime}`, { zone });
    for (let s = start; s.plus({ minutes: rule.slotInterval }) <= end; s = s.plus({ minutes: rule.slotInterval })) {
      if (s > now) out.push({ startsAt: s.toUTC().toJSDate(), label: s.toFormat("HH:mm") });
    }
  }
  return out;
}
```

यह shape क्यों:

- **Pure function**: एक जैसे inputs, एक जैसा output; database या असली घड़ी के बिना unit-testable।
- **Strings नहीं, instants**: `startsAt` एक UTC `Date` है, appointment पर stored और unique index द्वारा इस्तेमाल।
- **Validation save पर**: खराब availability doctor के save करते समय reject होती है, इसलिए generation को कभी अंदाज़ा नहीं लगाना पड़ता।

## इसे पक्का करने वाले tests

| Input | अपेक्षित |
|---|---|
| Mon 09:00–10:00, 30 min | 09:00, 09:30 |
| Mon 09:00–10:10, 30 min | 09:00, 09:30 (10:00 range से बाहर जाएगा) |
| Date मंगलवार है, सिर्फ़ Monday defined | `[]` |
| आज, now = 09:40, 09:00–11:00, 30 min | 10:00, 10:30 |
| `slotInterval: 0` | `[]` (और save पर reject) |
| Zone Asia/Kolkata, server TZ America/New_York, date 2026-11-16 | Monday के slots |
