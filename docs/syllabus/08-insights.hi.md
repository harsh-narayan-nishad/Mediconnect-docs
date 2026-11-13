# Insights

Mediconnect बनाने से क्या सीखा, ऐसे lessons के रूप में जो अगले project में काम आएँ।

## 1. Database ही अकेला ईमानदार referee है

Booking और story code का हर "पहले check, फिर write" एक व्यक्ति के click पर सही और दो के click पर गलत है। ==जो नियम कभी नहीं टूटने चाहिए वे database में हों== (unique indexes, atomic updates, transactions); code के नियम बस सुझाव हैं।

## 2. Default responses leak करते हैं

`res.json(user)` document का सब कुछ भेज देता है। Password hash और refresh token server से इसलिए बाहर नहीं गए कि किसी ने भेजना चुना, बल्कि इसलिए कि किसी ने न भेजना नहीं चुना। सुरक्षित shape को default बनाएँ: पहले `toJSON` transform, फिर साफ़ `select`s।

## 3. Healthcare में हर bug privacy bug है

Shopping app में public profile endpoint छोटी बात है। यहाँ वह जन्मतिथि और medical records का link उजागर करता है। जब data medical हो, हर public route को इस सवाल से जाँचें: "अगर कोई अजनबी यह id अंदाज़ा लगा ले तो?"

## 4. Time zones requirement हैं, detail नहीं

Slots, "आज", "visit हो चुकी है?" और reminders सब इस पर निर्भर हैं कि घड़ी *किसकी* है। Instants UTC में store करें, doctor का zone store करें, किनारों पर convert करें, और "now" कभी request के बाहर न निकालें।

## 5. Template product नहीं है

Doctor app पूरा लगता है क्योंकि admin template charts और tables के साथ आता है। असली data (accept करने वाले appointments, आज का schedule) जोड़ने में ही value है। Progress को end to end चलने वाले flows से मापें, render होने वाली screens से नहीं।

## 6. एक base URL, एक fetch wrapper

Hard-coded hosts इतने बढ़ गए कि sign-up login से अलग backend पर जाने लगा। एक `VITE_API_URL` और एक `authFetch` से यह असंभव हो जाता।

## 7. Free tiers UX को आकार देते हैं

Render की नींद सुबह की पहली search को 10 सेकंड का spinner बना देती है। या तो always-on instance के लिए भुगतान करें या उसके हिसाब से design करें: एक दोस्ताना "server जगा रहे हैं" state और clinic hours में keep-warm ping।

## 8. Comments version control नहीं हैं

नए schemas के ऊपर comments में रखे पुराने schemas से यह बताना कठिन हो गया कि कौन-से fields असली हैं (`doctorate` बनाम `degrees`, flat `startTime` बनाम `timeRanges`)। [Challenges](05-challenges.md) के दो bugs सीधे इसी उलझन से आए हैं।
