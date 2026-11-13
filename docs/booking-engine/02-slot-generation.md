# Slot generation

How a weekly pattern becomes the list of slots a patient sees for one date, the code that does it, and the edge cases that bite.

## The algorithm today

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

`getAvailableSlots` then:

1. `selectedDay = new Date(date).toLocaleString("en-US", { weekday: "long" })`.
2. Finds `availability.find(a => a.day === selectedDay)`.
3. For each `timeRange`, generates slots with that day's `slotInterval`.
4. Looks up accepted appointments for `(doctor, date)` and marks slots `booked` / `mine` / `available`.

**Complexity:** O(S + A) for S slots and A accepted appointments, with a hash map for the lookup. A day has at most a few dozen slots, so this is never the bottleneck; the database round trips are.

## Edge cases

| Case | Today's behaviour | Correct behaviour |
|---|---|---|
| Range not divisible by interval (09:00–10:10, 30 min) | Slots 09:00, 09:30, 10:00 — the last one ends at 10:30, after the range | Only emit a slot if `slotStart + interval ≤ end` |
| `slotInterval` missing or 0 | Missing: one slot, then the date becomes invalid and the loop stops. `0`: the clock never advances — an **infinite loop** that freezes the API | Validate `interval ≥ 5` when availability is saved |
| `end ≤ start` (typo "13:00"–"09:00") | Empty list | Reject on save |
| Overlapping ranges (09–12 and 11–13) | Duplicate 11:00, 11:30 | Merge ranges on save, or de-duplicate |
| Two entries for "Monday" | Only the first is used (`find`) | One entry per day; ranges inside it |
| Slot today that already started | Shown as available | Hide slots with start ≤ now (+ lead time) |
| DST day (in zones that have DST) | `setMinutes` uses server local time; a slot can vanish or repeat | Generate in the doctor's zone with a date library |
| Date string "2026-11-20" | Parsed as UTC midnight; weekday in **server** zone | Interpret the date in the **doctor's** zone |

### The time-zone trap, concretely
`new Date("2026-11-16")` is Monday 00:00 UTC. On Render (UTC) the weekday is "Monday" — correct. On a server in `America/New_York` the same instant is Sunday 19:00, so a Monday booking would look up **Sunday's** availability. The engine is correct only by the accident of where it runs.

## Proposed generator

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

Why this shape:

- **Pure function**: same inputs, same output; unit-testable without a database or a real clock.
- **Instants, not strings**: `startsAt` is a UTC `Date`, stored on the appointment and used by the unique index.
- **Validation lives on save**: bad availability is rejected when the doctor saves it, so generation never has to guess.

## Tests that pin it down

| Input | Expected |
|---|---|
| Mon 09:00–10:00, 30 min | 09:00, 09:30 |
| Mon 09:00–10:10, 30 min | 09:00, 09:30 (10:00 would overrun) |
| Date is a Tuesday, only Monday defined | `[]` |
| Today, now = 09:40, 09:00–11:00, 30 min | 10:00, 10:30 |
| `slotInterval: 0` | `[]` (and rejected on save) |
| Zone Asia/Kolkata, server TZ America/New_York, date 2026-11-16 | Monday slots |
