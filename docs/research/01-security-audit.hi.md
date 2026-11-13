# Security audit

**सवाल:** अगर Mediconnect कल असली patients के साथ live हो जाए, तो क्या गलत हो सकता है?

**तरीका:** API का हर route, controller, middleware और model, और दोनों frontends की हर network call और storage use पढ़ी। हर finding file, असर और fix बताती है। गंभीरता patients पर असर से: Critical (कई users का data उजागर), High (एक user का संवेदनशील data या service का दुरुपयोग), Medium, Low।

## Findings

| # | गंभीरता | Finding | कहाँ | Fix |
|---|---|---|---|---|
| 1 | Critical | Public doctor endpoints पूरे documents लौटाते हैं, **bcrypt password hashes** और **refresh tokens** समेत | `getDoctors`, `getDoctorById` (`doctorDashboardController.js`) | Public fields `.select()`; secrets हटाने वाला `toJSON` transform |
| 2 | Critical | **ZEGOCLOUD server secret** client bundle में hard-coded | `VideoConfrence.jsx` | अभी rotate करें; tokens server पर बनाएँ |
| 3 | High | Login पूरा user लौटाता है, hash और refresh token समेत; `localStorage` में stored | `login` (`authController.js`), `Login.jsx`, `SignInForm.tsx` | `toJSON` transform; सिर्फ़ `{ _id, fullname, role }` रखें |
| 4 | High | Medical files public, स्थायी Cloudinary URLs हैं | upload controllers | Authenticated delivery + signed, expire होने वाले URLs |
| 5 | High | `accessExpiry` कभी लागू नहीं; default 1970 बनता है | `Users.js`, `getUserDocuments` | Read पर expiry से filter; default `null` |
| 6 | High | कोई भी logged-in doctor किसी भी patient की file में upload कर सकता है | `uploadDocumentAsDoctor` | दोनों के बीच accepted appointment ज़रूरी |
| 7 | High | Mass assignment: doctor कोई भी field set कर सकता है (ratings, email, password hash) | `updateDoctorProfile` | Fields की allow-list |
| 8 | High | Login पर rate limiting नहीं | `server.js` | `express-rate-limit`, lockout |
| 9 | Medium | Id से public user profile (नाम, DOB, gender, photo); QR raw id encode करता है | `getUserById`, `QrCodeGenerator.jsx` | Signed share tokens; doctor login ज़रूरी |
| 10 | Medium | Access token 30 दिन चलता है | `generateAccessToken` | 15 मिनट |
| 11 | Medium | Server पर logout नहीं; refresh token valid रहता है | — | `POST /auth/logout` cookie और DB field साफ़ करे |
| 12 | Medium | `$regex` में बिना escape user input (ReDoS, errors) | `getDoctors` | Escape करें या text/search index |
| 13 | Medium | Patient route पर upload size/type limits नहीं | `uploadMiddleware.js` | `limits.fileSize`, MIME allow-list |
| 14 | Medium | `slotInterval: 0` infinite loop करता है (doctor account से DoS) | `slotGenerator.js` | Save पर validate |
| 15 | Medium | Doctors बिना verification खुद register होते हैं | `registerDoctor` | Registration number + manual approval |
| 16 | Low | Cookie `Secure`/`SameSite` एक सटीक `ALLOWED_ORIGINS` string से बँधा | `login` | `NODE_ENV` इस्तेमाल करें |
| 17 | Low | Security headers (`helmet`) नहीं, compression नहीं | `server.js` | दोनों जोड़ें |
| 18 | Low | Error responses में कभी-कभी raw error object | `respondToAppointment`, अन्य | एक error handler, internals नहीं |

## जो पहले से अच्छा है

- Passwords bcrypt (cost 10) से hash होते हैं, कभी plain text में stored नहीं।
- CORS allow-list है, `*` नहीं, और credentials सिर्फ़ listed origins को जाते हैं।
- Refresh token HttpOnly है और user के stored value से मिलाया जाता है, इसलिए पुराने tokens reject होते हैं।
- Booking user id token से लेती है, request body से नहीं।
- Appointment पर जवाब देना जाँचता है कि caller उसी appointment का doctor है।

## फ़ैसला

1. **किसी भी असली data से पहले:** 1–8 (Critical और High) ठीक करें। ये छोटे बदलाव हैं: दो transforms, कुछ `select`, एक rate limiter, एक allow-list, signed URLs और एक server token route।
2. ZEGOCLOUD secret तुरंत rotate करें, बाकी से अलग।
3. 9–18 को [production checklist](../PRODUCTION_CHECKLIST.md) में track करें।
4. हर phase के बाद यह audit दोबारा चलाएँ; वहाँ बताए पहले automated tests जोड़ें ताकि regressions पकड़े जाएँ।
