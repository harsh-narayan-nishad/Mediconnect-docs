# मेथडोलॉजी

Mediconnect किन tools और technologies से बना है, हर एक क्यों चुना गया, और उनके आस-पास काम करने का तरीका।

## Stack एक नज़र में

| Layer | Patient app | Doctor app | API |
|---|---|---|---|
| भाषा | JavaScript (JSX) | TypeScript (TSX) | JavaScript, ES modules (`"type": "module"`) |
| Framework | React 18 + Vite 5 | React 18 + Vite | Node.js पर Express 4 |
| Routing | `react-router-dom` 7, **HashRouter** | `react-router` 7, BrowserRouter | `/api/*` के नीचे Express routers |
| Styling | Tailwind CSS 3 + shadcn/ui (Radix) | Tailwind CSS 4 (admin template) | — |
| Data | `fetch`, `axios`, छोटा `authFetch` wrapper | `fetch` | Mongoose 8 → MongoDB Atlas |
| Files | `react-pdf` viewer | `react-dropzone` | `multer` + Cloudinary |
| Dates | `dayjs`, `date-fns`, `react-day-picker` | `flatpickr`, FullCalendar | `moment`, सादा `Date` |
| Real time | ZEGOCLOUD UIKit (WebRTC) | — | — |
| Auth | token `localStorage` में, refresh के लिए cookie | वही | `jsonwebtoken`, `bcrypt`, `cookie-parser` |
| Hosting | Netlify (`medconnect-user.netlify.app`) | static host | Render (`backend-453n.onrender.com`) |

## ये choices क्यों

- **एक API, दो clients.** Patients और doctors को अलग screens चाहिए पर data वही। एक Express API नियमों (कौन book कर सकता है, कौन record देख सकता है) को एक जगह रखती है।
- **MongoDB.** Doctor profiles अनियमित हैं (कई degrees, भाषाएँ, sub-specializations, weekly time ranges)। हर doctor का एक document इस shape में बिना दर्जनों join tables के फिट होता है।
- **Patient app में HashRouter.** Netlify `/` के लिए `index.html` देता है, और `#/doctors-page/123` कभी server तक नहीं पहुँचता, इसलिए deep links और QR codes बिना rewrite rules के चलते हैं। कीमत: भद्दे URLs और कोई server-side rendering नहीं।
- **Cloudinary.** PDFs और images store करता है, CDN से serve करता है और API host पर disk नहीं चाहिए (Render का free disk हर deploy पर मिट जाता है)।
- **ZEGOCLOUD.** कुछ lines में तैयार video UI; WebRTC signalling, TURN और UI हाथ से बनाना हफ़्तों का काम होता।
- **shadcn/ui.** Radix के ऊपर copy-in components भारी library के बिना accessible dialogs, tabs और calendar देते हैं।

## काम करने का तरीका

1. **Feature slices.** हर feature (search, booking, documents, stories) शुरू से अंत तक बना: model → route → controller → page।
2. **Commented history.** Schemas और controllers के पुराने versions नए वालों के ऊपर comments में रखे हैं (देखें `models/Doctors.js`)। सीखते समय उपयोगी; आगे git history पर निर्भर रहने की योजना है।
3. **Manual testing.** Flows deployed API के साथ browser में हाथ से जाँचे जाते हैं। अभी automated tests नहीं हैं; [production checklist](../../PRODUCTION_CHECKLIST.md) पहले जोड़ने वाले tests बताती है।
4. **Seed data.** `seed.js` local development के लिए `doctorslist.json` (अभी खाली) से doctors MongoDB में डालता है।

## Environment variables (API)

| नाम | उपयोग |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Access tokens sign करना |
| `REFRESH_TOKEN_SECRET` | Refresh tokens sign करना |
| `ALLOWED_ORIGINS` | Comma-separated CORS allow-list; cookie का `Secure` / `SameSite` भी यही तय करता है |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | File uploads |
| `NODE_ENV` | `development` (अभी इस्तेमाल न होने वाले) error handler में stack traces जोड़ता है |
