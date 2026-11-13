# 06 · System design

"Doctor appointment booking system design करें" का 45 मिनट में जवाब कैसे दें, Mediconnect को चलते उदाहरण और पूरी case study को reference answer के रूप में इस्तेमाल करते हुए।

## 45-मिनट की योजना

| मिनट | Step | क्या कहें |
|---|---|---|
| 0–5 | स्पष्ट करें | Users (patients, doctors, admins), core flows (search, slots, book, cancel, remind), scale, एक कठिन नियम: double booking नहीं |
| 5–10 | अनुमान | हर booking पर ~20 searches; bookings कम पर महत्वपूर्ण; storage पर files हावी |
| 10–15 | API + data model | Search, slots, book (idempotent), state बदलावों के endpoints; unique constraint वाले appointments |
| 15–25 | High-level design | Apps → gateway → search / profile / booking services → DB, search index, Redis, queue, notifier |
| 25–40 | गहराई | Booking correctness; slot generation और time zones; search ranking; notifications |
| 40–45 | Bottlenecks, trade-offs, विकास | Hot doctors, cache invalidation, multi-region, video के लिए buy बनाम build |

Reference answer: [Case study: doctor appointment platform design करें](../system-design/doctor-appointment-platform.md)।

## गहराई की cheat sheet

**Booking correctness**
- Invariant: हर (doctor, startsAt) पर एक confirmed appointment।
- DB में लागू करें: partial unique index / `UNIQUE … WHERE status='confirmed'`।
- Atomic transitions: `UPDATE … WHERE id = ? AND status = 'pending'`।
- Retries के लिए idempotency keys; UX के लिए optional Redis holds।

**Slots**
- Weekly rules + exceptions से derived; हर (doctor, date) पर cached; booking events से invalidate।
- Doctor के time zone में बनाए; UTC instants के रूप में stored।

**Search**
- Filters + text + geo वाला search engine; relevance, दूरी, rating, अगली availability से rank।
- Profile और booking events पर re-index।

**Notifications**
- Event bus → notifier; T−24 h, T−1 h पर reminders; idempotent sends (dedupe key)।

**Privacy**
- Private storage में records; signed URLs; expiry वाले हर-doctor grants; audit log; consent ledger।

## Interviewers को पसंद आने वाले follow-ups

| Follow-up | मज़बूत जवाब |
|---|---|
| एक मशहूर doctor 50 slots खोलता है और 9:00 पर 100 k लोग कोशिश करते हैं | Booking के आगे waiting room / queue; हर user के holds सीमित; DB constraint फिर भी correctness की गारंटी देता है |
| Bookings होने के बाद doctor availability बदलता है | Accepted appointments बने रहते हैं; प्रभावित patients को सूचना; availability बदलाव कभी bookings delete नहीं करते |
| Test कैसे करेंगे? | एक विजेता assert करने वाला parallel booking test; time zones और DST में slot generation के property tests |
| Notification service down हो तो? | Events queue में रहते हैं; backoff के साथ retry; booking पहले ही commit हो चुकी है |
| SQL या NoSQL? | दोनों चलते हैं; ज़रूरत uniqueness constraint और atomic conditional updates की है। Postgres में यह एक-line constraint है; MongoDB में partial unique index |

## अपने project का इस्तेमाल करें

Design को Mediconnect से तुलना करके ख़त्म करें: "मेरे project में पहला version check करके insert करता था; यह race है और ऊपर का design इसे ऐसे हटाता है।" इससे किताबी जवाब सबूत बन जाता है।
