# Frontend

**Computer networks · Frontend।** Patient app (Netlify पर React + Vite) और doctor app network का उपयोग कैसे करते हैं: browser से क्या निकलता है, किस protocol पर, और हर choice की कीमत क्या है।

## यह कहाँ बैठता है

```mermaid
flowchart LR
  B["Browser<br/>patient app<br/>medconnect-user.netlify.app"]
  B -->|"HTTPS GET index.html, JS, CSS"| N["Netlify CDN<br/>static files"]
  B -->|"HTTPS JSON + Authorization: Bearer JWT"| A["Render: Express API<br/>backend-453n.onrender.com"]
  B -.->|"HTTPS + HttpOnly refreshToken cookie<br/>only /api/auth/refresh-token"| A
  B -->|"HTTPS GET images / PDFs"| C["Cloudinary CDN<br/>res.cloudinary.com"]
  B <-->|"WebSocket + WebRTC, UDP / TURN"| Z["ZEGOCLOUD<br/>video consultation"]
```

## कौन-सी call किस protocol का उपयोग करती है

| Feature | Call | यही style क्यों |
|---|---|---|
| App load | `GET /` → `index.html` + hashed bundles | CDN पर static files: edge पर cached, कोई server code नहीं। |
| Deep link / QR | `/#/User-page/<id>` | `#` के बाद का हिस्सा कभी server तक नहीं पहुँचता, इसलिए Netlify को rewrite rule नहीं चाहिए। |
| Doctors खोजना | `GET /api/doctors/doctors?page=&limit=15&search=&city=&specialization=&language=` (axios) | Query string = cacheable, shareable, दोहराना सुरक्षित। |
| Free slots | `GET /api/appointments/slots?doctorId=&date=YYYY-MM-DD` | Public `GET`; optional Bearer token सिर्फ़ "mine" slots mark करता है। |
| Book करना | `authFetch` से `POST /api/appointments/request` | Body में choice जाती है; `POST` क्योंकि कुछ बनता है। |
| Record upload | `POST /api/user/dashboard/documents/upload` (`multipart/form-data`) | एक request में binary file; API उसे आगे Cloudinary भेजती है। |
| Video call | ZEGOCLOUD SDK: signalling के लिए WebSocket, UDP पर WebRTC media (TURN/TCP fallback) | Real-time audio/video को low latency चाहिए; UDP देर से आया packet छोड़ देता है, इंतज़ार नहीं करता। |

## Wire पर session

1. `credentials: "include"` के साथ `POST /api/auth/login`। Response body में `token` आता है; response `Set-Cookie: refreshToken=…; HttpOnly` भी set करता है।
2. Token `localStorage` में जाता है और हर protected call `Authorization: Bearer <token>` जोड़ती है।
3. अगर कोई call **401** लौटाए, तो `authFetch` `POST /api/auth/refresh-token` बुलाता है (browser cookie जोड़ देता है), नया token save करता है और एक बार retry करता है।
4. Refresh fail हो तो storage साफ़ करके user को `#/login` भेजता है।

```js title="src/utils/authFetch.js (condensed)" principle="Retry once after a silent refresh"
const response = await fetch(BASE_URL + url, config);
if (response.status !== 401) return response;
const refreshRes = await fetch(BASE_URL + '/api/auth/refresh-token', { method: 'POST', credentials: 'include' });
if (!refreshRes.ok) throw new Error('Refresh token failed');
const { token } = await refreshRes.json();
localStorage.setItem('token', token);
return await fetch(BASE_URL + url, { ...config, headers: { ...config.headers, Authorization: `Bearer ${token}` } });
```

### Cookie को sites पार क्यों करनी पड़ती है
App `netlify.app` पर है, API `onrender.com` पर: अलग sites। Cookie cross-site तभी जाती है जब `SameSite=None; Secure` हो, और request `credentials: "include"` इस्तेमाल करे **और** API उसी origin के लिए `Access-Control-Allow-Credentials: true` लौटाए।

## इस page के networking विचार

| विचार | कहाँ दिखता है |
|---|---|
| DNS + TLS handshake | Load के बाद API की पहली call; उसके बाद keep-alive से दोबारा इस्तेमाल। |
| CORS preflight (`OPTIONS`) | `Authorization` या `Content-Type: application/json` वाली हर call "non-simple" है, इसलिए browser पहले पूछता है। |
| Caching | Netlify hashed assets देता है; API responses cache नहीं होते (`Cache-Control` नहीं), इसलिए हर slot lookup ताज़ा है। |
| Latency छिपाना | Infinite scroll (`IntersectionObserver`) आख़िरी card दिखते ही अगले 15 doctors पहले से ले आता है। |
| NAT traversal | WebRTC public address खोजने के लिए STUN और direct connect न हो पाने पर relay के लिए TURN इस्तेमाल करता है। |

## Tradeoffs

- **Token `localStorage` में:** origins के पार चलता है और reload पर बचा रहता है, पर कोई भी XSS उसे पढ़ सकता है। In-memory token + refresh cookie ज़्यादा सुरक्षित है।
- **Components में hard-coded hosts:** लिखने में तेज़, पर sign-up एक अलग backend बुलाने लगा। एक `VITE_API_URL` इसे ठीक करता है।
- **Request de-duplication नहीं:** search box में typing हर keystroke पर request भेजती है (`searchTerm` पर `useEffect` से)। ~300 ms debounce calls को दस गुना घटाता है।
