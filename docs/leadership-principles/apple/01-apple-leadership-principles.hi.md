# Apple की लीडरशिप

Apple कोई numbered leadership list प्रकाशित नहीं करता। वह अपनी investor site पर values का एक छोटा set प्रकाशित करता है, और नीचे वही headings इस्तेमाल हुए हैं। हर एक के नीचे का text मौलिक है और बताता है कि product Mediconnect होने पर उस value का क्या मतलब है।

Reference: [Apple, Our Values (investor.apple.com/our_values)](https://investor.apple.com/our_values/)

## Accessibility

**Mediconnect में:** बीमार या बुज़ुर्ग patient बिना मदद के book कर सके।

- Keyboard और screen-reader के अनुकूल dialogs, tabs और calendars (Radix primitives)।
- Slot grid पर बड़े tap targets और पढ़ने लायक contrast, light और dark दोनों themes में।
- Audio-first fallback और जहाँ संभव हो captions के साथ video consultations।

## Education

**Mediconnect में:** patients और doctors को समझाएँ कि platform उनके data के साथ क्या करता है।

- Share करने के पल पर सरल व्याख्या: यह record कौन देखेगा, और कब तक।
- कुछ fail हो तो साफ़ messages, आगे क्या करना है उसके साथ।
- ये docs product के पीछे की engineering सिखाते हैं, उस पर बनाने वाले हर व्यक्ति के लिए।

## Environment

**Mediconnect में:** कुशल software कम ऊर्जा बर्बाद करता है।

- हर keystroke पर fetch न करें; search debounce करें और लोकप्रिय queries cache करें।
- पूरी files memory में buffer करने की जगह uploads stream करें।
- Static apps CDN से serve करें; API हल्की रखें (`select`, `lean()`)।

## Inclusion & Diversity

**Mediconnect में:** हर patient की सेवा करें, चाहे उनकी भाषा, gender या जगह कुछ भी हो।

- `gender` विकल्पों में "other" शामिल है; forms सिर्फ़ ज़रूरी बातें पूछते हैं।
- भाषा और city से search ताकि बड़े शहरों के बाहर के patients को भी सेवा मिले।
- Multilingual interface लक्ष्य के रूप में, English और हिन्दी से शुरू।

## Privacy

**Mediconnect में:** health platform के लिए privacy मूल value है।

- Private storage में records, short-lived signed URLs से खुलते हैं।
- Expiry, revocation और audit log के साथ हर-doctor access।
- Browser में secrets नहीं, responses में password hashes नहीं, raw id की जगह short-lived token वाला QR ([Security audit](../../research/01-security-audit.md))।

## Racial Equity and Justice

**Mediconnect में:** इलाज तक बराबर पहुँच, और कोई ranking जो patients या doctors के समूहों को नुकसान पहुँचाए नहीं।

- Search ranking relevance, दूरी और availability पर आधारित, इस पर नहीं कि कौन ज़्यादा भुगतान करता है।
- ईमानदार नकारात्मक अनुभव रखते हुए stories में दुर्व्यवहार की moderation।
- किसी भी भविष्य के recommendation feature में bias पर नज़र रखें, और उसे मापें।

## Supply Chain Innovation

**Mediconnect में:** "supply chain" उन services का set है जिन पर product निर्भर है।

- हर vendor (Render, Atlas, Cloudinary, ZEGOCLOUD) एक boundary के पीछे है ताकि बदला जा सके।
- हर vendor की सीमाएँ जानें (free-tier नींद, per-minute pricing) और उनकी योजना बनाएँ।
- Dependencies कम और ताज़ा रखें; ज्ञात vulnerabilities patch करें (जैसे इन docs के लिए Next.js upgrade)।
