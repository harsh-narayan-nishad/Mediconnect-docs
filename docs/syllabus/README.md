# Overview

Mediconnect at a glance, followed by the chapters of the syllabus. Mediconnect is a healthcare platform with three parts: a **patient app** (find a doctor, book a slot, keep medical records, share them by QR, join a video consultation), a **doctor app** (sign in, dashboard, calendar) and an **Express + MongoDB API** that both apps share.

## 1. Sub-systems

- A. Authentication (patients and doctors, one login route, role chosen at sign-in)
- B. Session handling (JWT access token + HttpOnly refresh-token cookie, silent refresh in `authFetch`)
- C. Doctor discovery (search by name, specialization, city and language; infinite scroll)
- D. Doctor profile (details, fees, languages, availability, patient stories)
- E. Slot generation (weekly availability → concrete time slots for a date)
- F. Appointment booking (request → pending → accepted / denied → completed)
- G. Doctor response workflow (accept or deny with a reason)
- H. Medical-record storage (PDF / image upload to Cloudinary)
- I. Record sharing and access control (per-doctor grants with optional expiry)
- J. QR-based profile sharing (a QR that opens the patient's profile page)
- K. Patient stories (one verified review per completed visit)
- L. Video consultation (ZEGOCLOUD WebRTC room)
- M. Patient dashboard (profile, appointments, documents, QR tabs)
- N. Doctor dashboard (metrics, monthly chart, demographics, recent appointments)
- O. Notifications (not built yet: accept / deny should reach the patient)
- P. Payments (not built yet: `fee` and `emergencyFee` exist on the doctor model)

## 2. Difficulty map

| Level | Sub-systems | Why |
|---|---|---|
| Easy | A, C, D, M, N | CRUD screens over well-understood data; most of the work is UI. |
| Medium | B, E, H, J, K | Each has one subtle rule: token expiry, time zones, file limits, who may see a QR, "only after a real visit". |
| Hard | F, G, I, L, O, P | Concurrency (two patients, one slot), authorisation on medical data, real-time media, money. |

---

## III. Hard

### A. Appointment booking without double-booking

- **i. Scope:** Generate slots from weekly availability, let many patients request at once, guarantee one accepted booking per slot, handle cancellations and no-shows.
- **ii. Difficulty:** Hard
- **iii. Note:** The current code checks, then inserts. Making the database the single arbiter (a unique index or an atomic claim) is the real work. See [Concurrency and double-booking](../booking-engine/03-concurrency-and-double-booking.md).

### B. Medical-record access control

- **i. Scope:** Patients upload records, grant a doctor access, optionally with an expiry, and revoke it. Doctors upload records into a patient's file.
- **ii. Difficulty:** Hard
- **iii. Note:** The schema already stores `access[{ doctor, accessExpiry }]`; enforcing expiry on every read, auditing access and keeping files private on Cloudinary are what remain.

### C. Video consultation

- **i. Scope:** A private room per appointment, joinable only by its patient and doctor, at the booked time.
- **ii. Difficulty:** Hard
- **iii. Note:** Today any visitor gets a random room. A server-issued token tied to the appointment id fixes privacy.

### D. Notifications and reminders

- **i. Scope:** Tell the patient when a request is accepted or denied; remind both sides before the visit.
- **ii. Difficulty:** Medium–Hard
- **iii. Note:** Needs a job scheduler and at least one channel (email, SMS or push), plus idempotency so a retry never sends twice.

### E. Payments

- **i. Scope:** Collect the consultation fee at booking, refund on denial, settle to the doctor.
- **ii. Difficulty:** Hard
- **iii. Note:** A payment gateway webhook must be the source of truth; the booking becomes "accepted" only after the payment is confirmed.

## Chapters

- [Methodologies: tools and technology](03-methodologies/01-tools-and-technology.md)
- Core CSE: CN, OS, DBMS, OOPs — each with a Frontend and an Express backend page (open **Core CSE** in the menu)
- [Challenges](05-challenges.md)
- [System Design](06-system-design/01-system-design.md)
- [Insights](08-insights.md)
- [Research references](07-research-references.md)
