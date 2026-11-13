# Google की लीडरशिप

नीचे के दस headings Google की खुद के बारे में प्रकाशित "ten things" list से हैं। हर एक के नीचे का text मौलिक है और बताता है कि Mediconnect बनाते समय उस विचार का क्या मतलब है।

Reference: [Google, Ten things we know to be true (about.google/philosophy)](https://about.google/philosophy/)

## 1. Focus on the user and all else will follow.

**Mediconnect में:** patient app तब खोलता है जब वह बीमार या परेशान है; हर screen उसे कम से कम मेहनत में सही doctor तक पहुँचाए।

- Search filters वही हैं जिनमें patient सोचता है: specialization, city, भाषा।
- Slot grid सिर्फ़ चुनाव के लिए ज़रूरी चीज़ दिखाता है: समय और वह ख़ाली है या पहले से आपका।
- जब कोई feature platform की मदद करे पर patient की नहीं (हर doctor का पूरा document दिखाना), patient जीतता है: सिर्फ़ public fields लौटाएँ।

## 2. It's best to do one thing really, really well.

**Mediconnect में:** वह एक काम है patient को सही doctor के साथ confirmed appointment दिलाना।

- Booking correctness (double-booking नहीं) payments या chat जैसे नए features से पहले।
- Local-only `Chat.jsx` widget और template dashboard pages तब तक ध्यान भटकाते हैं जब तक booking शुरू से अंत तक न चले।
- Records, QR और video appointment का साथ देने के लिए हैं, अलग products के रूप में नहीं।

## 3. Fast is better than slow.

**Mediconnect में:** धीमी पहली search टूटा हुआ app लगती है।

- Render का free tier सो जाता है; पहली request में सेकंड लग सकते हैं। Always-on instance या साफ़ "server जगा रहे हैं" state अनुभव ठीक करते हैं ([Render cold starts](../../research/04-render-cold-starts.md))।
- Search debounced हो और index इस्तेमाल करे, `skip` के साथ `$regex` scan नहीं।
- Slots हर request पर O(slots) में बनते हैं; खर्च database round trips का है, इसलिए हर (doctor, date) पर cache करें।

## 4. Democracy on the web works.

**Mediconnect में:** patients के अनुभव दूसरे patients को चुनने में मदद करते हैं।

- Patient stories भीड़ की आवाज़ हैं, पर सिर्फ़ उनसे जो सच में गए (पिछला accepted appointment)।
- हर patient की हर doctor पर एक story, ताकि एक आवाज़ कई बार न गिने।
- Stories से निकला recommendation हिस्सा, उस stored `ratings` number से ज़्यादा ईमानदार है जिसे कोई update नहीं करता।

## 5. You don't need to be at your desk to need an answer.

**Mediconnect में:** patients phone से book करते हैं, अक्सर धीमे network पर, कभी clinic के waiting room से।

- QR code उसी पल के लिए बना है: phone पर दिखाएँ, doctor scan करे।
- Layouts phone की चौड़ाई पर चलें; slot buttons के tap targets बड़े हों।
- Video consultations mobile networks पर टिकें (TURN relays, bandwidth गिरने पर audio-first)।

## 6. You can make money without doing evil.

**Mediconnect में:** health data कभी product नहीं है।

- Records सिर्फ़ patient के चुने doctors के साथ, जब तक वह चाहे, share होते हैं।
- Fees (`fee`, `emergencyFee`) booking से पहले साफ़ दिखाई जाती हैं।
- Medical data पर न बिक्री, न विज्ञापन; हर उद्देश्य के लिए consent दर्ज ([Health data privacy](../../research/03-health-data-privacy.md))।

## 7. There's always more information out there.

**Mediconnect में:** doctor का profile नाम और specialization से ज़्यादा है।

- Degrees, certifications, भाषाएँ, अनुभव और असली stories patient को फ़ैसला करने में मदद करती हैं।
- Search इन सबको cover करे, `degrees` समेत (आज query अभी भी पुराना `doctorate` field खोजती है)।
- Patient के upload किए records doctor को visit से पहले संदर्भ देते हैं।

## 8. The need for information crosses all borders.

**Mediconnect में:** अकेले भारत में कई भाषाएँ हैं; patients को अपनी भाषा बोलने वाला doctor मिलना चाहिए।

- `languagesSpoken` एक मुख्य search filter है।
- Docs खुद English और हिन्दी में हैं; product भी यही कर सकता है।
- Time zones साफ़ संभाले जाते हैं ताकि slot का मतलब हर जगह एक ही instant हो।

## 9. You can be serious without a suit.

**Mediconnect में:** healthcare गंभीर है; interface को ठंडा होने की ज़रूरत नहीं।

- Codes की जगह दोस्ताना, सरल भाषा के messages ("This slot is already booked")।
- शांत, पढ़ने लायक design; errors बताते हैं आगे क्या करें।
- गंभीरता उन details में दिखती है जो मायने रखती हैं: privacy, correctness, साफ़ fees।

## 10. Great just isn't good enough.

**Mediconnect में:** "मेरे click करने पर चलता है" मानक नहीं है।

- Database द्वारा लागू booking invariant, parallel race test से साबित।
- Client bundles में कभी secrets नहीं, responses में कभी password hashes नहीं।
- हर fix bugs की पूरी श्रेणी बंद करता है (unique indexes, `toJSON` transforms), सिर्फ़ एक instance नहीं।
