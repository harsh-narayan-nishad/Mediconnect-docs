# Customer Obsession

> Leaders customer से शुरू करते हैं और पीछे की ओर काम करते हैं। वे customer का भरोसा जीतने और बनाए रखने के लिए पूरी ताक़त से काम करते हैं।

## Interviewer क्या सुनता है
- आपने असली users से बात की (या उन्हें ध्यान से देखा), सिर्फ़ spec से नहीं।
- आपने जो सीखा उसकी वजह से product बदला।
- आप customer की समस्या उनके शब्दों में बता सकते हैं।

## Mediconnect कहानी — expire होने वाला record access

- **Situation:** Mediconnect patients को reports upload करने देता था और doctors को दिखाने की योजना थी। इस पर patients की चिंता आसानी से कही जा सकती है: "अगर मैं एक visit के लिए एक doctor के साथ reports share करूँ, तो क्या वे सब कुछ हमेशा देख पाएँगे?" [बताएँ आपने यह किससे सुना, या कैसे validate किया।]
- **Task:** ऐसी sharing design करना जिसे patients सच में इस्तेमाल करें, doctors का काम कठिन किए बिना।
- **Action:** Patient के वाक्य से पीछे की ओर काम किया। हर document और हर doctor पर access design किया, optional expiry के साथ (`access: [{ doctor, accessExpiry }]`), और QR code को clinic पर sharing का पल बनाया। आगे का काम ईमानदारी से लिखा: हर read पर expiry जाँचनी होगी, files signed URLs के साथ private होनी चाहिए, और हर access log होना चाहिए।
- **Result:** Data model समय-सीमित, हर-doctor sharing support करता है, जो "मेरे doctors के साथ सब share करो" toggle कभी नहीं देता। **Result (target):** हर read पर expiry लागू और private file URLs, [production checklist](../../PRODUCTION_CHECKLIST.md) में tracked। सीख: healthcare में भरोसा ही feature है।

## तैयार रखने लायक follow-ups
- *आपको कैसे पता चला कि यह मायने रखता है?* — [आपका सबूत: बातचीत, feedback, या आपने विचार को कैसे परखा।]
- *आपने अभी क्या नहीं बनाया?* — Expiry का enforcement और private file URLs। साफ़ कहें।
- *सफलता कैसे मापेंगे?* — हर patient का share rate और दोबारा sharing; अनचाहे access की शिकायतें शून्य होनी चाहिए।
