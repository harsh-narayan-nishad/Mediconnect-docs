# Uber's Leadership Principles

The eight headings below follow the cultural norms Uber has published. The text under each one is original: it says what the norm means when the product is Mediconnect, a platform that connects patients with doctors for booking, records and video consultations.

## We build globally, we live locally.

**In Mediconnect:** one platform, but every clinic and city is different.

- Search by `city` and `languagesSpoken` so patients find doctors near them who speak their language.
- Slots are generated in the doctor's own time zone, not the server's.
- Local rules (consent, telemedicine guidelines) are part of the design, not an afterthought.

**Question to ask:** does this work for a small-town clinic as well as a city hospital?

## We are customer obsessed.

**In Mediconnect:** there are two customers, patients and doctors, and both must trust the platform.

- Patients: correct bookings, private records, clear fees.
- Doctors: a real inbox to accept or deny requests (today missing in the doctor app), no double-booked slots.
- Every public route is reviewed from the patient's side: "what could a stranger see here?"

## We celebrate differences.

**In Mediconnect:** patients differ in language, age, ability and comfort with technology.

- Plain words over jargon; large tap targets on slot buttons.
- English and हिन्दी (and more) as product languages, not just docs.
- Accessible components (Radix dialogs, keyboard-usable controls).

## We do the right thing. Period.

**In Mediconnect:** with health data, the right thing is not optional.

- Rotate the leaked ZEGOCLOUD secret immediately.
- Stop returning password hashes and refresh tokens from any route.
- Verify doctors before listing them; never let anyone register as a doctor unchecked.

## We act like owners.

**In Mediconnect:** own the flow, not just the file.

- The person who builds booking also owns its race test, its monitoring and its failure messages.
- Fix the root cause (frozen clock in `storyController.js`), not only the symptom.
- Leave every area cleaner: one API base URL, one error format.

## We persevere.

**In Mediconnect:** some problems take several attempts.

- Free-tier cold starts, time zones and concurrency do not have one-line fixes; measure, change, measure again.
- Keep shipping in small steps while the big fixes (records service, consent ledger) land.
- When a vendor or host fails, have a fallback (phone number on the appointment).

## We value ideas over hierarchy.

**In Mediconnect:** the best idea wins, wherever it comes from.

- A doctor's or receptionist's feedback about scheduling can reshape the availability model.
- Design proposals are written down (like the [booking engine](../../booking-engine/README.md) docs) so anyone can challenge them.
- Disagreements are settled with tests and data, not titles.

## We make big bold bets.

**In Mediconnect:** some bets are worth it once the basics are solid.

- Telemedicine with recordings and e-prescriptions.
- Integration with national health records (ABDM).
- Scaling from one city to a country ([Scaling to millions](../../architecture/05-scaling-to-millions.md)), only after correctness and privacy are proven.
