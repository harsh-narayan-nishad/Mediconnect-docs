# Render cold starts

**सवाल:** सुबह की पहली doctor search में कई सेकंड क्यों लगते हैं, जबकि बाकी तेज़ हैं?

## Findings

- API **Render की free web service** (`backend-453n.onrender.com`) पर चलती है। Free services **traffic के बिना कुछ समय बाद spin down** होती हैं और अगली request पर spin up।
- Cold start में शामिल: container शुरू होना, Node boot, `dotenv`, Mongoose/Cloudinary import, फिर Atlas से `mongoose.connect` (DNS SRV lookup + TLS + auth)। इसके बाद ही `app.listen(5000)` चलता है।
- Patient app में इसके लिए कोई ख़ास state नहीं: skeleton loader घूमता है, और user हार मानकर दोबारा कोशिश करे तो अगली बार तेज़, इसलिए समस्या random लगती है।
- `authFetch` की refresh call भी cold instance पर पड़ सकती है, जिससे token refresh hang जैसा लगता है।

## विकल्प

| विकल्प | खर्च | असर | Notes |
|---|---|---|---|
| Paid always-on instance | मासिक शुल्क | कोई cold start नहीं | सबसे सरल, और असली users के लिए वैसे भी ज़रूरी |
| Keep-warm ping (clinic hours में हर ~10 min cron) | Free | कम cold starts | Free tier की भावना के ख़िलाफ़; शायद allowed न हो; रात में फिर cold |
| बेहतर UX | Free | Users इंतज़ार समझते हैं | 3 s बाद "server जगा रहे हैं…" message; अपने-आप retry |
| DB connect से पहले listen, readiness बताना | Free | पहला byte तेज़; health check "starting" बता सकता है | DB वाली requests को इंतज़ार करना या साफ़ fail होना होगा |
| Static data (doctor list) CDN पर | Free | API जागते समय search चलती है | बासी data; सिर्फ़ public fields के लिए |

## मापने की योजना

Server पर log करें: process start time, Mongo connected होने का समय, पहली request serve होने का समय। Client पर: पहली API call से response तक का समय, > 5 s हो तो "cold" tag। हर बदलाव से पहले और बाद तुलना करें।

## फ़ैसला

Demos के लिए: "server जगा रहे हैं" message और automatic retry जोड़ें (free, आज ही)। असली users के लिए: always-on instance पर जाएँ; cold starts ग़ायब होंगे और मापने की योजना इसकी पुष्टि करेगी।
