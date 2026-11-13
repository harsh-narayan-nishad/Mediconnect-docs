# Netflix की लीडरशिप

Netflix अपनी culture चार core principles के रूप में प्रकाशित करता है, पहले के अंदर आठ values के साथ। नीचे के headings उसी प्रकाशित संरचना पर हैं। हर एक के नीचे का text मौलिक है और बताता है कि product Mediconnect होने पर उस विचार का क्या मतलब है।

Reference: [Netflix culture, jobs.netflix.com/culture](https://jobs.netflix.com/culture)

## The Dream Team

**Mediconnect में:** एक छोटी team जहाँ हर व्यक्ति पूरा flow own कर सके: booking, records, video, या doctor app।

- लोगों पर schema से screen तक पूरी ownership का भरोसा किया जाता है।
- Reviews नतीजे देखते हैं (क्या booking असली patients के लिए चलती है?), लिखी lines नहीं।
- Patients के भरोसे का सम्मान technical skill जितना ही hiring मानक है।

**पूछने लायक सवाल:** क्या मैं इस व्यक्ति पर अकेले medical records में बदलाव ship करने का भरोसा करूँगा?

### Selflessness
Shared समस्या ठीक करें (एक `VITE_API_URL`, एक `authFetch`), भले आपका अपना feature पहले से चलता हो।

### Judgment
जानें कौन-से जोखिम पलटे जा सकते हैं (video vendor चुनना) और कौन-से नहीं (health data leak होना), और उसी हिसाब से काम करें।

### Candor
साफ़ कहें कि doctor dashboard sample data दिखाता है, और login password hashes leak करता है, इससे पहले कि कोई और ढूँढे।

### Creativity
सबसे सरल सही tool से समस्या हल करें: distributed lock की जगह partial unique index।

### Courage
Correctness ठीक करने के लिए feature रोकें; stakeholder से कहें "असली patients के लिए अभी तैयार नहीं"।

### Inclusion
अलग भाषाएँ बोलने वाले, पुराने phones इस्तेमाल करने वाले, या apps में सहज न होने वाले patients के लिए design करें।

### Curiosity
पूछें कि story submit क्यों fail होता है, और तब तक पूछते रहें जब तक तीनों कारण न मिलें, सिर्फ़ पहला नहीं।

### Resilience
जब free host सो जाए या vendor fail हो, तो सलीके से degrade करें और patient को सूचित रखें।

## People Over Process

**Mediconnect में:** कम नियम, पर साफ़ संदर्भ कि क्या मायने रखता है।

- भारी approval process की जगह छोटी [production checklist](../../PRODUCTION_CHECKLIST.md)।
- Invariant ("हर slot पर एक patient") तय होने के बाद engineers तय करते हैं कि समस्या कैसे ठीक करें।
- संदर्भ लिखा जाता है (ये docs) ताकि फ़ैसले एक व्यक्ति पर निर्भर न हों।

## Uncomfortably Exciting

**Mediconnect में:** healthcare कठिन क्षेत्र है; ऊँचा लक्ष्य रखें पर जोखिम पर ईमानदार रहें।

- Telemedicine, records और booking एक साथ छोटी team के लिए महत्वाकांक्षी हैं।
- छोटे हिस्से जल्दी असली users तक पहुँचाएँ, पर तेज़ी के लिए privacy से कभी समझौता न करें।
- Incidents (double booking, leak) को सीख मानें, बिना दोष के लिखें।

## Great and Always Better

**Mediconnect में:** हर iteration system को ज़्यादा सुरक्षित और सरल छोड़े।

- Commented-out पुराने schemas हटाएँ; git history पर निर्भर रहें।
- Code checks को एक-एक करके database guarantees से बदलें।
- मापें: cold-start समय, `409 SLOT_TAKEN` दर, doctor को request का जवाब देने में लगा समय।
