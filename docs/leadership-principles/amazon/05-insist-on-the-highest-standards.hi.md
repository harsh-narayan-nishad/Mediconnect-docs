# Insist on the Highest Standards

> Leaders के मानक लगातार ऊँचे होते हैं। वे सुनिश्चित करते हैं कि defects आगे न जाएँ और समस्याएँ ऐसे ठीक हों कि ठीक ही रहें।

## Interviewer क्या सुनता है
- आपने एक instance नहीं, समस्याओं की पूरी श्रेणी ठीक की।
- आपका मानक measurable है (एक test, एक constraint, एक metric)।

## Mediconnect कहानी — invariant को database में ले जाना

- **Situation:** Booking insert से पहले code check से double-booking रोकने की कोशिश करती थी, और request accept करना slot जाँचता ही नहीं था। हाथ से click करके यह समस्या कभी नहीं दिखती।
- **Task:** "हर slot पर एक patient" को किसी भी timing में सच बनाना, सिर्फ़ तब नहीं जब testers एक-एक करके click करें।
- **Action:** Race को काग़ज़ पर दिखाया (`await`s के पार दो requests का गुँथना) और एक test design किया जो एक slot पर 50 parallel accepts चलाता है। और checks या timeout वाला lock जोड़ना ठुकराया, क्योंकि दोनों फिर भी timing पर निर्भर हैं। Accepted `(doctor, date, startTime)` पर partial unique index जोड़ा, accept को atomic `findOneAndUpdate({ status: "pending" })` बनाया, `E11000` को `409 SLOT_TAKEN` पर map किया, और sibling requests को auto-deny किया। Details: [Concurrency और double-booking](../../booking-engine/03-concurrency-and-double-booking.md)।
- **Result (target):** Race test हर बार pass होता है, और manual check हटाया जा सकता है क्योंकि database गलत state को मना कर देता है। [Implement करने के बाद अपने मापे नतीजे से बदलें।]

## Follow-ups
- *छोटे app के लिए यह over-engineering नहीं?* — यह एक index और एक query है; गलत होने की कीमत एक appointment पर दो patients है।
- *यही मानक और कहाँ लगाया?* — हर patient की हर doctor पर एक story; हर patient की हर slot पर एक pending request।
