# ओवरव्यू

Mediconnect एक नज़र में, फिर syllabus के chapters। Mediconnect एक healthcare platform है जिसके तीन हिस्से हैं: **patient app** (doctor खोजें, slot book करें, medical records रखें, QR से share करें, video consultation में जुड़ें), **doctor app** (sign in, dashboard, calendar) और एक **Express + MongoDB API** जिसे दोनों apps इस्तेमाल करते हैं।

## 1. Sub-systems

- A. Authentication (patients और doctors, एक login route, role sign-in पर चुना जाता है)
- B. Session handling (JWT access token + HttpOnly refresh-token cookie, `authFetch` में silent refresh)
- C. Doctor discovery (नाम, specialization, city और भाषा से search; infinite scroll)
- D. Doctor profile (details, fees, भाषाएँ, availability, patient stories)
- E. Slot generation (weekly availability → किसी तारीख़ के असली time slots)
- F. Appointment booking (request → pending → accepted / denied → completed)
- G. Doctor response workflow (accept या कारण के साथ deny)
- H. Medical-record storage (PDF / image का Cloudinary पर upload)
- I. Record sharing और access control (हर doctor के लिए grant, optional expiry के साथ)
- J. QR-based profile sharing (एक QR जो patient का profile page खोलता है)
- K. Patient stories (हर पूरी हुई visit पर एक verified review)
- L. Video consultation (ZEGOCLOUD WebRTC room)
- M. Patient dashboard (profile, appointments, documents, QR tabs)
- N. Doctor dashboard (metrics, monthly chart, demographics, recent appointments)
- O. Notifications (अभी नहीं बना: accept / deny patient तक पहुँचना चाहिए)
- P. Payments (अभी नहीं बना: doctor model पर `fee` और `emergencyFee` मौजूद हैं)

## 2. Difficulty map

| Level | Sub-systems | क्यों |
|---|---|---|
| Easy | A, C, D, M, N | जाने-पहचाने data पर CRUD screens; ज़्यादातर काम UI का है। |
| Medium | B, E, H, J, K | हर एक में एक बारीक नियम है: token expiry, time zones, file limits, QR कौन देख सकता है, "सिर्फ़ असली visit के बाद"। |
| Hard | F, G, I, L, O, P | Concurrency (दो patients, एक slot), medical data पर authorisation, real-time media, पैसा। |

---

## III. Hard

### A. Double-booking के बिना appointment booking

- **i. Scope:** Weekly availability से slots बनाना, कई patients को एक साथ request करने देना, हर slot पर एक ही accepted booking की गारंटी, cancellations और no-shows संभालना।
- **ii. Difficulty:** Hard
- **iii. Note:** अभी code पहले check करता है, फिर insert। Database को अकेला निर्णायक बनाना (unique index या atomic claim) ही असली काम है। देखें [Concurrency और double-booking](../booking-engine/03-concurrency-and-double-booking.md)।

### B. Medical-record access control

- **i. Scope:** Patients records upload करते हैं, किसी doctor को access देते हैं, चाहें तो expiry के साथ, और वापस लेते हैं। Doctors patient की file में records upload करते हैं।
- **ii. Difficulty:** Hard
- **iii. Note:** Schema में `access[{ doctor, accessExpiry }]` पहले से है; हर read पर expiry लागू करना, access का audit और Cloudinary पर files को private रखना बाकी है।

### C. Video consultation

- **i. Scope:** हर appointment के लिए एक private room, जिसमें सिर्फ़ उसका patient और doctor, booked समय पर, जुड़ सकें।
- **ii. Difficulty:** Hard
- **iii. Note:** आज हर visitor को एक random room मिलता है। Appointment id से बँधा server-issued token privacy ठीक करता है।

### D. Notifications और reminders

- **i. Scope:** Request accept या deny होने पर patient को बताना; visit से पहले दोनों को याद दिलाना।
- **ii. Difficulty:** Medium–Hard
- **iii. Note:** एक job scheduler और कम से कम एक channel (email, SMS या push) चाहिए, साथ में idempotency ताकि retry कभी दो बार न भेजे।

### E. Payments

- **i. Scope:** Booking पर consultation fee लेना, deny होने पर refund, doctor को settlement।
- **ii. Difficulty:** Hard
- **iii. Note:** Payment gateway का webhook ही source of truth होना चाहिए; booking payment confirm होने के बाद ही "accepted" बने।

## Chapters

- [Methodologies: tools और technology](03-methodologies/01-tools-and-technology.md)
- Core CSE: CN, OS, DBMS, OOPs — हर एक के Frontend और Express backend pages (menu में **कोर CSE** खोलें)
- [Challenges](05-challenges.md)
- [System Design](06-system-design/01-system-design.md)
- [Insights](08-insights.md)
- [Research references](07-research-references.md)
