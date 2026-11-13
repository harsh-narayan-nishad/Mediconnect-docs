# Authentication और sessions

Patients और doctors sign up, log in कैसे करते हैं, logged in कैसे रहते हैं और log out कैसे होते हैं, patient app, doctor app और API तीनों में।

## Accounts

| | Patient | Doctor |
|---|---|---|
| Collection | `Users` | `Doctors` |
| Sign-up route | `POST /api/auth/register/user` | `POST /api/auth/register/doctor` |
| Sign-up पर ज़रूरी | नाम, email, phone, password, age, DOB, gender, location | नाम, email, password, consent |
| बाद में पूरा होने वाला profile | photo, documents | specialization, degrees, city, fee, भाषाएँ, availability (`PUT /api/doctor/dashboard/profile`) |

Save से पहले passwords **bcrypt, cost 10** से hash होते हैं। Email हर collection में unique है, इसलिए वही email एक बार patient और एक बार doctor के रूप में हो सकता है।

## Login और tokens

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant DB as MongoDB
  B->>A: POST /api/auth/login {email, password, role}
  A->>DB: findOne({email}) in Users or Doctors (by role)
  A->>A: bcrypt.compare(password, hash)
  A->>A: sign access JWT {id, role} (JWT_SECRET, 30 d)
  A->>A: sign refresh JWT {id, role} (REFRESH_TOKEN_SECRET, 30 d)
  A->>DB: user.refreshToken = refresh, save()
  A-->>B: 200 {token, user} + Set-Cookie refreshToken (HttpOnly, 7 d)
  B->>B: localStorage.token = token, localStorage.user = user
```

| Token | कहाँ रहता है | Lifetime | किससे signed |
|---|---|---|---|
| Access token (login) | `localStorage.token`, `Bearer` के रूप में भेजा जाता है | **30 दिन** (code comment "short-lived" कहता है) | `JWT_SECRET` |
| Access token (refresh) | वही | 1 घंटा | `JWT_SECRET` |
| Refresh token | HttpOnly cookie + DB में `refreshToken` field | JWT 30 दिन, cookie 7 दिन | `REFRESH_TOKEN_SECRET` |

## Logged in बने रहना

`verifyToken` (middleware) token न भेजने पर **403** और invalid या expired होने पर **401** लौटाता है। Patient app का `authFetch` 401 पर प्रतिक्रिया देता है:

1. Cookie के साथ `POST /api/auth/refresh-token`।
2. API JWT verify करती है **और** जाँचती है कि वह उस user के stored `refreshToken` के बराबर है, इसलिए पुराने login का token reject होता है।
3. नया 1-घंटे का access token आता है; मूल request एक बार retry होती है।
4. कुछ भी fail हो: `token` और `user` साफ़, `#/login` पर जाएँ।

सिर्फ़ कुछ components `authFetch` इस्तेमाल करते हैं (booking, stories); बाकी token के साथ सीधे `fetch` बुलाते हैं और refresh नहीं करते।

## Log out

Navbar `localStorage` से `user` (और `token`) हटाता है। कोई logout route नहीं है, इसलिए refresh cookie और stored `refreshToken` expire होने तक valid रहते हैं। Cookie साफ़ करने और DB field को null करने वाला `POST /api/auth/logout` server पर भी session ख़त्म करेगा।

## Roles और authorisation

- JWT में `role` है, पर कोई middleware उसे नहीं जाँचता। Authorisation controllers के अंदर **ownership** से होता है: जैसे `respondToAppointment` जाँचता है कि `appointment.doctor === req.user.id`।
- Login पर role request body से आता है। `role: "doctor"` भेजने वाला patient `Doctors` में खोजा जाता है और बस नहीं मिलता, इसलिए यह escalation नहीं है, पर `requireRole("doctor")` middleware इरादा साफ़ करता है।

## ज्ञात समस्याएँ और fixes

| समस्या | जोखिम | Fix |
|---|---|---|
| Login पूरा user लौटाता है, `password` hash और `refreshToken` समेत | Hash और token `localStorage` में, किसी भी XSS से पढ़े जा सकते हैं | उन्हें हटाने वाला `toJSON` transform |
| 30-दिन का access token | चोरी हुआ token एक महीना चलता है | 15-मिनट का access token; refresh पर निर्भर रहें |
| Cookie `Secure`/`SameSite=None` सिर्फ़ तब जब `ALLOWED_ORIGINS` बिल्कुल एक URL हो | दूसरा origin जुड़ते ही refresh टूटता है | `NODE_ENV === "production"` पर आधारित करें |
| `/login` पर rate limit नहीं | Password guessing | `express-rate-limit`, N failures के बाद lockout |
| Doctor sign-up में verification नहीं | कोई भी doctor के रूप में register कर सकता है | Listing से पहले medical-council registration number + manual approval |
