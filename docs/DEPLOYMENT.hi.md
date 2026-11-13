# डिप्लॉयमेंट

Mediconnect का हर हिस्सा कहाँ चलता है, उसे local कैसे चलाएँ, और deploy कैसे करें (इस documentation site समेत)।

## क्या कहाँ चलता है

| हिस्सा | Host | URL | Build |
|---|---|---|---|
| Patient app | Netlify | `https://medconnect-user.netlify.app` | `npm run build` → `dist/` (Vite) |
| Doctor app | कोई भी static host (Netlify / Vercel) | — | `npm run build` → `tsc -b && vite build` → `dist/` |
| API | Render web service (free) | `https://backend-453n.onrender.com` | `npm install`, start `node server.js` |
| Database | MongoDB Atlas | `MONGO_URI` | — |
| Files | Cloudinary | `res.cloudinary.com/<cloud>` | — |
| Video | ZEGOCLOUD | — | — |
| Docs (यह site) | Vercel | — | `npm run build` (`docs/**/*.md` bundle करता है, फिर `next build`) |

## Local चलाएँ

```bash title="API" principle="Database first, then the server"
cd Mediconnect_backend-main/backend
npm install
cat > .env <<'ENV'
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>/mediconnect
JWT_SECRET=<long random string>
REFRESH_TOKEN_SECRET=<another long random string>
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
CLOUDINARY_CLOUD_NAME=<cloud>
CLOUDINARY_API_KEY=<key>
CLOUDINARY_API_SECRET=<secret>
ENV
npx nodemon server.js        # http://localhost:5000
node seed.js                 # optional: loads doctorslist.json (currently empty)
```

```bash title="Patient app"
cd Medconnect-User-main
npm install
# point the app at the local API: change BASE_URL in src/utils/authFetch.js
# and the hard-coded hosts in components (search for onrender.com)
npm run dev                  # http://localhost:5173
```

```bash title="Doctor app"
cd Medconnect-Doctors-main
npm install
npm run dev                  # next free port, e.g. http://localhost:5174
```

```bash title="Docs site"
cd mediconnect-docs
npm install
npm run dev                  # http://localhost:3000 (rebuilds the docs index first)
```

## Render पर API deploy करें

1. नई **Web Service** → repo जोड़ें, root `Mediconnect_backend-main/backend`।
2. Build `npm install`, start `node server.js`।
3. ऊपर के `.env` का हर variable जोड़ें। `ALLOWED_ORIGINS` = deployed app URLs, comma-separated, अंत में slash नहीं।
4. Atlas → Network Access: Render के outbound IPs allow करें (या free tier पर मज़बूत password के साथ `0.0.0.0/0`)।

Free plan निष्क्रियता के बाद सो जाता है; तब पहली request में कई सेकंड लगते हैं।

## Netlify पर patient app deploy करें

Build `npm run build`, publish `dist`। HashRouter की वजह से redirect rules नहीं चाहिए। अगर app कभी BrowserRouter पर जाए, तो `/* /index.html 200` के साथ `public/_redirects` जोड़ें।

## Vercel पर docs deploy करें

1. Repo import करें, **Root Directory** `mediconnect-docs` रखें।
2. Framework preset **Next.js**; build command `npm run build` (इसका `prebuild` step Markdown bundle करता है)।
3. कोई environment variable नहीं चाहिए। हर page static है (`generateStaticParams`)।

Document जोड़ना: `name.md` (और चाहें तो `name.hi.md`) `mediconnect-docs/docs/<folder>/` में डालें, फिर rebuild करें। पहला `# Heading` title बनता है; folder menu section तय करता है।

## Release checklist

- [ ] `ALLOWED_ORIGINS` में हर deployed frontend है
- [ ] Secrets सिर्फ़ host के environment में हैं, repo या bundle में कभी नहीं
- [ ] Atlas user के पास न्यूनतम अधिकार हैं (एक database पर read/write)
- [ ] Smoke test: sign up, log in, search, book, upload, QR खोलें
- [ ] असली patients से पहले [Production checklist](PRODUCTION_CHECKLIST.md) देखें
