# Frontend

**Operating systems · Frontend।** Browser एक छोटा operating system है: वह एक main thread पर tasks schedule करता है, हर tab की memory संभालता है, और timers, storage और devices का मालिक है। यह page दिखाता है कि ये विचार patient और doctor apps में कहाँ मिलते हैं।

## Main thread और event loop

React rendering, click handlers और `fetch` callbacks सब एक thread पर चलते हैं। `await fetch(...)` उसे block नहीं करता: network का काम कहीं और होता है और response आने पर callback queue में लगता है।

| Mediconnect में task | किस queue में जाता है | असर |
|---|---|---|
| "Confirm appointment" click | Task queue (input event) | `handleConfirmAppointment` चलता है |
| `await res.json()` resolve | Microtask queue | अगले paint से पहले async function आगे बढ़ता है |
| `setState(...)` | React द्वारा scheduled | एक re-render में batch |
| `IntersectionObserver` callback (infinite scroll) | Task queue | `page` बढ़ाता है, जिससे अगली fetch चलती है |
| `QrCodeGenerator` में `setInterval(…, 10)` | Timer queue | `counter` 1 होने तक हर 10 ms पर चलता है |

### असल में एक long task
`react-pdf` pdf.js से PDF parse करता है, जो एक **Web Worker** (अलग OS thread) इस्तेमाल करता है ताकि बड़ी report scrolling को न जमाए। कोई और भारी काम (जैसे upload से पहले image compress करना) भी worker में जाना चाहिए।

## Timers और scheduling

- Browsers background tabs में timers को धीमा करते हैं (≥ 1 s, अक्सर ज़्यादा)। "आपका consultation 5:00 में शुरू होगा" जैसा countdown हर tick पर `Date.now()` से निकले, ticks गिनकर नहीं।
- `QrCodeGenerator` एक QR बनाने के लिए counter से guard किया 10 ms interval इस्तेमाल करता है। एक सादा `useEffect` जो उसे एक बार बनाए, सरल है और guard गलत होने पर loop नहीं कर सकता।

## Memory

| कहाँ | क्या रखता है | जोखिम |
|---|---|---|
| React state | Doctor list हर page पर 15 से बढ़ती है (`[...prev, ...newDoctors]`) | लंबा scroll सैकड़ों cards memory और DOM में रखता है; list virtualization सिर्फ़ दिखने वाली rows रखता है। |
| `localStorage` (~5 MB हर origin, synchronous) | `token`, `user` (पूरा user object), `searchHistory`, `chatMessages`, हर user का dropdown state | Main thread पर synchronous I/O; और stored `user` में अभी password hash भी है। |
| Object URLs / canvases | QR canvas, PDF pages | छोड़ने चाहिए (`URL.revokeObjectURL`) वरना tab बंद होने तक leak होते हैं। |

## Processes, isolation और permissions

- हर site अपने renderer **process** में चलती है (site isolation)। Netlify app Cloudinary या ZEGOCLOUD की memory नहीं पढ़ सकता, भले वे एक tab में हों।
- Video call **camera और microphone** माँगती है: browser device access को वैसे ही नियंत्रित करता है जैसे OS hardware को, permission prompt और indicator के साथ।
- `localStorage` origin के सभी tabs में shared है। एक tab में logout `token` हटाता है, पर दूसरे tab को अपनी अगली call पर ही पता चलता है (या `storage` event listener से, जो app अभी इस्तेमाल नहीं करता)।

## UI में दिखने वाले concurrency bugs

- **Stale responses:** "car" फिर "card" type करने पर दो searches जाती हैं; पहली आख़िर में जवाब दे तो "card" query के नीचे "car" के नतीजे दिखते हैं। हर search पर `AbortController`, या out-of-order responses को नज़रअंदाज़ करना, इसे ठीक करता है।
- **Double submit:** confirm button `loading` से disable होता है, जो double click से दो bookings जाने से रोकता है। दो tabs ऐसा करें तब भी server को सुरक्षित रहना चाहिए।
