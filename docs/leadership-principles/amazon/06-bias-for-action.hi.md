# Bias for Action

> Business में speed मायने रखती है। कई फ़ैसले और काम पलटे जा सकते हैं और उन्हें लंबे अध्ययन की ज़रूरत नहीं। हम सोचे-समझे जोखिम को महत्व देते हैं।

## Interviewer क्या सुनता है
- आपने पलटे जा सकने वाले और न पलटे जा सकने वाले फ़ैसलों में फ़र्क किया।
- पलटे जा सकने वाले पर तेज़ी से चले और जोखिम को सीमित रखा।

## Mediconnect कहानी — video consultations

- **Situation:** Video consultation वह feature था जो Mediconnect को booking form से ज़्यादा बनाता था, पर WebRTC (signalling, STUN/TURN, UI) बनाने में हफ़्ते लगते।
- **Task:** काम करता consultation room जल्दी users के सामने लाना।
- **Action:** Vendor choice को पलटा जा सकने वाला माना: ZEGOCLOUD का prebuilt UIKit एक component (`VideoConfrence.jsx`) और एक route (`#/video`) के पीछे जोड़ा, ताकि बाद में बदला जा सके। Demo जल्दी चलाने के लिए vendor का test token इस्तेमाल किया। [बताएँ कितना समय लगा।]
- **Result:** करीब 40 lines of code में काम करता video room। सोचे-समझे जोखिम की कीमत बाद में साफ़ हुई: test token server secret को browser में डालता है और rooms appointments से बँधे नहीं हैं। [Video doc](../../VIDEO_CONSULTATION.md) fix दर्ज करता है: हर appointment पर server पर बने tokens, और secret rotate करना।

## Follow-ups
- *क्या फिर वैसे ही करोगे?* — Vendor के लिए हाँ; demo से आगे test token ship करने के लिए नहीं। Token endpoint पहले दिन से server पर रखूँगा; यह एक घंटे का काम है।
- *इसे पलटा जा सकने वाला किसने बनाया?* — एक component boundary; और कोई SDK import नहीं करता।
