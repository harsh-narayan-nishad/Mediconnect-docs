# Booking engine — engineering overview

The part of Mediconnect that turns a doctor's weekly hours into bookable slots and makes sure ==each slot goes to exactly one patient==. Small in code (one utility, one controller), large in consequences: a wrong answer here means two patients in one room or an empty clinic.

This folder documents **how it works today, where it is wrong, and how to make it correct**, written the way you would defend it in a backend or system-design interview.

## Documents

- [Requirements and model](01-requirements-and-model.md) — what the engine must guarantee, the data it uses, the state machine
- [Slot generation](02-slot-generation.md) — from `{ day, timeRanges, slotInterval }` to `["09:00", "09:30", …]`, time zones, edge cases
- [Concurrency and double-booking](03-concurrency-and-double-booking.md) — the race, three fixes compared, the one chosen
- [Security, reliability and the interview playbook](04-security-reliability-interview.md) — abuse cases, failure modes, likely questions

## The problem in one paragraph

A doctor works "Mondays 9–1 and 5–8, 30-minute slots". Patients pick a date, see which half-hours are free, and ask for one; the doctor confirms. Many patients may look at the same Monday at the same time. The engine must show availability fast, never confirm two people for one slot, survive retries and crashes, and get the day right for a doctor in Pune whose server runs in UTC.

## Architecture at a glance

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

## Numbers to remember

| Quantity | Value |
|---|---|
| Slot interval | per day, set by the doctor (15, 30 …) |
| Slots in a 9–13 range at 30 min | 8 |
| Round trips to book today | 3 reads + 3 writes |
| Guarantee against double-booking today | none (code check) |
| Guarantee with the fix | unique index (database-enforced) |
