# Google's Leadership Principles

The ten headings below follow the "ten things" list that Google published about itself. The text under each is original and shows what the idea means when you are building Mediconnect.

Reference: [Google, Ten things we know to be true (about.google/philosophy)](https://about.google/philosophy/)

## 1. Focus on the user and all else will follow.

**In Mediconnect:** a patient opens the app because they are unwell or worried; every screen should get them to the right doctor with the least effort.

- Search filters are the ones a patient thinks in: specialization, city, language.
- The slot grid shows only what matters for a choice: the time and whether it is free or already yours.
- When a feature helps the platform but not the patient (showing every doctor's full document), the patient wins: return only public fields.

## 2. It's best to do one thing really, really well.

**In Mediconnect:** the one thing is getting a patient a confirmed appointment with the right doctor.

- Booking correctness (no double-booking) comes before new features like payments or chat.
- The local-only `Chat.jsx` widget and template dashboard pages are distractions until booking works end to end.
- Records, QR and video exist to support the appointment, not as separate products.

## 3. Fast is better than slow.

**In Mediconnect:** a slow first search feels like a broken app.

- Render's free tier sleeps; the first request can take seconds. An always-on instance or a clear "waking the server" state fixes the experience ([Render cold starts](../../research/04-render-cold-starts.md)).
- Search should be debounced and use an index, not a `$regex` scan with `skip`.
- Slots are computed per request in O(slots); the cost is the database round trips, so cache per (doctor, date).

## 4. Democracy on the web works.

**In Mediconnect:** patients' experiences help other patients choose.

- Patient stories are the crowd's voice, but only from people who really visited (a past accepted appointment).
- One story per patient per doctor stops one voice from counting many times.
- A recommendation share computed from stories is more honest than a stored `ratings` number nobody updates.

## 5. You don't need to be at your desk to need an answer.

**In Mediconnect:** patients book from a phone, often on a slow network, sometimes from the clinic waiting room.

- The QR code is built for that moment: show it on a phone, a doctor scans it.
- Layouts must work at phone width; slot buttons need large tap targets.
- Video consultations must survive mobile networks (TURN relays, audio-first when bandwidth drops).

## 6. You can make money without doing evil.

**In Mediconnect:** health data is never the product.

- Records are shared only with doctors the patient chooses, for as long as they choose.
- Fees (`fee`, `emergencyFee`) are shown up front before booking.
- No selling or advertising on medical data; consent is recorded for every purpose ([Health data privacy](../../research/03-health-data-privacy.md)).

## 7. There's always more information out there.

**In Mediconnect:** a doctor's profile is more than a name and a specialization.

- Degrees, certifications, languages, experience and real stories help a patient decide.
- Search should cover all of them, including `degrees` (today the query still looks for the old `doctorate` field).
- Records a patient uploads give the doctor context before the visit.

## 8. The need for information crosses all borders.

**In Mediconnect:** India alone has many languages; patients should find a doctor who speaks theirs.

- `languagesSpoken` is a first-class search filter.
- The docs themselves come in English and हिन्दी; the product can follow.
- Time zones are handled explicitly so slots mean the same instant everywhere.

## 9. You can be serious without a suit.

**In Mediconnect:** healthcare is serious; the interface does not need to be cold.

- Friendly, plain-language messages ("This slot is already booked") instead of codes.
- A calm, readable design; errors explain what to do next.
- Seriousness shows in the details that matter: privacy, correctness, clear fees.

## 10. Great just isn't good enough.

**In Mediconnect:** "it works when I click it" is not the bar.

- A booking invariant enforced by the database, proved by a parallel race test.
- Secrets never in client bundles, password hashes never in responses.
- Each fix closes a class of bugs (unique indexes, `toJSON` transforms), not just one instance.
