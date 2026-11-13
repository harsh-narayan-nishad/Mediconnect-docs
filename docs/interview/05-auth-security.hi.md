# 05 · Auth और security

Authentication, authorisation और web security, Mediconnect के login, tokens, CORS और उसके [Security audit](../research/01-security-audit.md) के findings के साथ जवाब।

## Authentication

| सवाल | जवाब | Mediconnect में |
|---|---|---|
| Passwords कैसे store हों? | धीमा, salted hash (bcrypt/argon2); कभी encrypted नहीं, कभी plain नहीं। | `bcrypt.hash(password, 10)`। |
| JWT में क्या होता है? | Header, payload (claims), signature; base64url, **encrypted नहीं**। Payload कोई भी पढ़ सकता है। | `{ id, role, iat, exp }`। |
| Access + refresh tokens क्यों? | Short-lived access tokens चोरी होने पर नुकसान सीमित करते हैं; long-lived refresh token (बेहतर सुरक्षित) नए लाता है। | Access 30 d (बहुत लंबा), refresh HttpOnly cookie में। |
| JWT revoke कैसे करें? | छोटी expiry, और server-side जाँच: refresh tokens rotate करें और हर user का current वाला (या token version) store करें। | Refresh token `user.refreshToken` से मिलाया जाता है। |
| Browser में access token कहाँ रखें? | Memory सबसे सुरक्षित; `localStorage` XSS से पढ़ा जा सकता है; HttpOnly cookies को CSRF सुरक्षा चाहिए। | आज `localStorage`। |

## Authorisation

- **Authentication** = आप कौन हैं; **authorisation** = आप क्या कर सकते हैं।
- Mediconnect **ownership** से authorise करता है (appointment का doctor उसका जवाब दे सकता है) — अच्छा — पर कुछ routes में यह छूटा है: कोई भी doctor किसी भी patient की file में upload कर सकता है; कोई भी logged-in user `/documents/:userId` माँग सकता है (सिर्फ़ allowed documents लौटते हैं, जो सही filter है)।
- **IDOR** (insecure direct object reference): किसी और के data तक पहुँचने के लिए URL में id बदलना। `GET /api/users/users/:id` design से public है पर DOB उजागर करता है: IDOR-जैसा leak।

## Web security

| विषय | मुख्य बात | Mediconnect में |
|---|---|---|
| CORS | Browser इसे लागू करता है; servers allowed origins बताते हैं। Auth mechanism नहीं। | `ALLOWED_ORIGINS` से allow-list, `credentials: true`। |
| Cookies | `HttpOnly` (JS नहीं), `Secure` (सिर्फ़ HTTPS), `SameSite` (default `Lax`; cross-site के लिए `None`, `Secure` ज़रूरी)। | Refresh cookie; `SameSite=None` सिर्फ़ तब जब env string ठीक मेल खाए। |
| CSRF | Cookies ले जाने वाली cross-site request। `SameSite`, CSRF tokens, या auth के लिए cookies न इस्तेमाल करके रोकें। | सिर्फ़ refresh route cookie इस्तेमाल करता है, और वह token लौटाता है, जिसे attacker का page पढ़ नहीं सकता (CORS)। |
| XSS | Inject हुई script user बनकर चलती है। React default रूप से text escape करता है; ख़तरा `dangerouslySetInnerHTML` और third-party scripts में है। | `localStorage` में tokens XSS को ज़्यादा नुकसानदेह बनाते हैं। |
| Injection | Untrusted input code/query की तरह समझा जाना। | User input से `$regex`; bodies में `{ "$gt": "" }` objects (NoSQL injection) से validation द्वारा बचें। |
| Secrets | Client bundles या repos में कभी नहीं। | Client में ZEGOCLOUD secret — rotate करें। |
| Rate limiting | Login attempts और महँगे endpoints सीमित करें। | अभी नहीं। |

## OWASP Top 10 mapping

| OWASP 2021 | Mediconnect finding |
|---|---|
| A01 Broken Access Control | Doctor किसी भी patient की file में upload; `accessExpiry` लागू नहीं; public user profile |
| A02 Cryptographic Failures | Public APIs से लौटते password hashes |
| A04 Insecure Design | Check-then-act booking; raw id वाला QR |
| A05 Security Misconfiguration | Env string से बँधे cookie flags; `helmet` नहीं |
| A07 Identification and Authentication Failures | 30-दिन का access token; rate limit नहीं; server logout नहीं |
| A08 Software and Data Integrity | Client bundle में secret |

## अभ्यास के सवाल

1. *Access token expire होने पर क्या होता है, बताइए।* (401 → `authFetch` → cookie से refresh → DB से मिलान → नया token → एक बार retry → वरना logout।)
2. *किसी doctor के साथ 7 दिनों के लिए medical record share करना कैसे design करेंगे?* (`expiresAt` वाली grant row; grant जाँचने के बाद हर view पर signed URL; revoke; audit log।)
3. *Login से `user` लौटाने में क्या गलत है?* (उसमें hash और refresh token हैं; `toJSON` transform इस्तेमाल करें।)
4. *SPA में third-party API secret सुरक्षित कैसे रखें?* (Client में नहीं रख सकते; अपने server पर short-lived tokens बनाएँ।)
