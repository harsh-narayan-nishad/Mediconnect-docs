# 07 · Project walkthrough और behavioural

Interview में Mediconnect कैसे पेश करें: 2-मिनट pitch, आने वाले deep-dive सवाल, और behavioural कहानियाँ।

## 2-मिनट pitch

"Mediconnect एक healthcare platform है जिसमें patient app, doctor app और shared Express + MongoDB API है। Patients specialization, city और भाषा से doctors खोजते हैं, हर doctor के weekly hours से बने free slots देखते हैं, appointment request करते हैं, अपने medical records Cloudinary पर रखते हैं, QR code से profile share करते हैं, और ZEGOCLOUD से video consultation में जुड़ते हैं। Doctors dashboard में sign in करते हैं।

मुझे सबसे दिलचस्प हिस्सा correctness और privacy लगता है। Code review में मैंने पाया कि booking check-then-insert इस्तेमाल करती थी और accept कभी slot नहीं जाँचता था, इसलिए double booking संभव थी; fix है partial unique index और atomic state transitions। मैंने यह भी पाया कि public endpoints password hashes लौटाते थे और video secret client bundle में था, और प्राथमिकता क्रम में fixes के साथ एक audit लिखा। आगे जारी रखता तो वे fixes ship करता, records को signed, expire होने वाले URLs से private बनाता, और doctor dashboard को असली appointments से जोड़ता।"

आख़िरी paragraph को उस समय तक जो आपने सच में implement किया है उसके हिसाब से बदलें।

## अपेक्षित deep-dive सवाल

| सवाल | आपका जवाब कहाँ है |
|---|---|
| Booking शुरू से अंत तक समझाइए | [Appointment booking](../APPOINTMENT_BOOKING.md) |
| Slots कैसे बनते हैं? Time zones? | [Slot generation](../booking-engine/02-slot-generation.md) |
| Double booking कैसे रोकते हैं? | [Concurrency और double-booking](../booking-engine/03-concurrency-and-double-booking.md) |
| Login कैसे जीवित रहता है? | [Authentication और sessions](../AUTH_AND_SESSIONS.md) |
| Patient के records कौन देख सकता है? | [Medical records और QR](../MEDICAL_RECORDS_AND_QR.md) |
| MongoDB क्यों? कौन-से indexes? | [Data model और database](../architecture/04-data-model-and-database.md) |
| 10× / 1000× पर क्या टूटेगा? | [लाखों तक scaling](../architecture/05-scaling-to-millions.md) |
| आप अलग क्या करते? | [Insights](../syllabus/08-insights.md) |

## "आपके project की कमज़ोरियाँ क्या हैं?"

तीन तैयार रखें, हर एक fix के साथ:

1. **Booking race** → database constraint + atomic transitions।
2. **Secrets का leak** (responses में hashes, bundle में video secret) → `toJSON` transforms, server-minted tokens।
3. **Doctor app ज़्यादातर template है** → `GET /api/appointments/doctor` और accept/deny जोड़ें।

## Behavioural कहानियाँ (STAR)

[Leadership principles](../leadership-principles/README.md) में तैयार:

| Prompt | कहानी |
|---|---|
| किसी bug को खोज निकालने के बारे में बताइए | [Dive Deep: story submit fail](../leadership-principles/amazon/03-dive-deep.md) |
| जब आपने असहज मुद्दा उठाया | [Earn Trust: leak और template](../leadership-principles/amazon/04-earn-trust.md) |
| जब आप तेज़ी से चले | [Bias for Action: video consultations](../leadership-principles/amazon/06-bias-for-action.md) |
| जब आपने मानक ऊँचा किया | [Insist on the Highest Standards: DB में invariant](../leadership-principles/amazon/05-insist-on-the-highest-standards.md) |
| जब आपने user के बारे में सोचा | [Customer Obsession: expire होने वाला record access](../leadership-principles/amazon/01-customer-obsession.md) |

## Delivery tips

- पहले system बनाएँ (तीन boxes और API), फिर बोलें।
- सटीक नाम इस्तेमाल करें: `requestAppointment`, `authFetch`, `generateTimeSlots`। सटीकता ownership दिखाती है।
- संख्याएँ तभी बताएँ जब वे असली हों: हर range में slots, file sizes, मापी latencies।
- जब न पता हो, बताएँ आप क्या और कैसे मापेंगे।
