# Deployment

Where each part of Mediconnect runs, how to run it locally, and how to deploy it (including this documentation site).

## What runs where

| Part | Host | URL | Build |
|---|---|---|---|
| Patient app | Netlify | `https://medconnect-user.netlify.app` | `npm run build` → `dist/` (Vite) |
| Doctor app | Any static host (Netlify / Vercel) | — | `npm run build` → `tsc -b && vite build` → `dist/` |
| API | Render web service (free) | `https://backend-453n.onrender.com` | `npm install`, start `node server.js` |
| Database | MongoDB Atlas | `MONGO_URI` | — |
| Files | Cloudinary | `res.cloudinary.com/<cloud>` | — |
| Video | ZEGOCLOUD | — | — |
| Docs (this site) | Vercel | — | `npm run build` (bundles `docs/**/*.md`, then `next build`) |

## Run locally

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

## Deploy the API on Render

1. New **Web Service** → connect the repo, root `Mediconnect_backend-main/backend`.
2. Build `npm install`, start `node server.js`.
3. Add every variable from the `.env` above. `ALLOWED_ORIGINS` = the deployed app URLs, comma-separated, no trailing slash.
4. Atlas → Network Access: allow Render's outbound IPs (or `0.0.0.0/0` with a strong password while on the free tier).

The free plan sleeps after inactivity; the first request then takes several seconds.

## Deploy the patient app on Netlify

Build `npm run build`, publish `dist`. HashRouter means no redirect rules are needed. If the app ever moves to BrowserRouter, add `public/_redirects` with `/* /index.html 200`.

## Deploy the docs on Vercel

1. Import the repo, set **Root Directory** to `mediconnect-docs`.
2. Framework preset **Next.js**; build command `npm run build` (its `prebuild` step bundles the Markdown).
3. No environment variables are needed. Every page is static (`generateStaticParams`).

Adding a document: drop `name.md` (and optionally `name.hi.md`) into `mediconnect-docs/docs/<folder>/`, then rebuild. The first `# Heading` becomes the title; the folder decides the menu section.

## Release checklist

- [ ] `ALLOWED_ORIGINS` lists every deployed frontend
- [ ] Secrets are only in the host's environment, never in the repo or bundle
- [ ] Atlas user has least privilege (read/write on one database)
- [ ] Smoke test: sign up, log in, search, book, upload, open QR
- [ ] See the [Production checklist](PRODUCTION_CHECKLIST.md) before real patients
