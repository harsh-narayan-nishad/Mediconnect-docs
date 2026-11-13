# Methodologies

The tools and technologies Mediconnect is built with, why each was chosen, and the way of working around them.

## The stack at a glance

| Layer | Patient app | Doctor app | API |
|---|---|---|---|
| Language | JavaScript (JSX) | TypeScript (TSX) | JavaScript, ES modules (`"type": "module"`) |
| Framework | React 18 + Vite 5 | React 18 + Vite | Express 4 on Node.js |
| Routing | `react-router-dom` 7, **HashRouter** | `react-router` 7, BrowserRouter | Express routers under `/api/*` |
| Styling | Tailwind CSS 3 + shadcn/ui (Radix) | Tailwind CSS 4 (admin template) | — |
| Data | `fetch`, `axios`, a small `authFetch` wrapper | `fetch` | Mongoose 8 → MongoDB Atlas |
| Files | `react-pdf` viewer | `react-dropzone` | `multer` + Cloudinary |
| Dates | `dayjs`, `date-fns`, `react-day-picker` | `flatpickr`, FullCalendar | `moment`, plain `Date` |
| Real time | ZEGOCLOUD UIKit (WebRTC) | — | — |
| Auth | token in `localStorage`, cookie for refresh | same | `jsonwebtoken`, `bcrypt`, `cookie-parser` |
| Hosting | Netlify (`medconnect-user.netlify.app`) | static host | Render (`backend-453n.onrender.com`) |

## Why these choices

- **One API, two clients.** Patients and doctors need different screens but the same data. A single Express API keeps the rules (who may book, who may see a record) in one place.
- **MongoDB.** Doctor profiles are irregular (several degrees, languages, sub-specializations, weekly time ranges). A document per doctor fits that shape without a dozen join tables.
- **HashRouter in the patient app.** Netlify serves `index.html` for `/`, and `#/doctors-page/123` never reaches the server, so deep links and QR codes work with no rewrite rules. The cost is uglier URLs and no server-side rendering.
- **Cloudinary.** Stores PDFs and images, serves them over a CDN and needs no disk on the API host (Render's free disk is wiped on every deploy).
- **ZEGOCLOUD.** A pre-built video UI in a few lines; building WebRTC signalling, TURN and the UI by hand would be weeks of work.
- **shadcn/ui.** Copy-in components on top of Radix give accessible dialogs, tabs and a calendar without a heavy component library.

## Way of working

1. **Feature slices.** Each feature (search, booking, documents, stories) was built end to end: model → route → controller → page.
2. **Commented history.** Old versions of schemas and controllers are kept as comments above the new ones (see `models/Doctors.js`). Useful while learning; the plan is to rely on git history instead.
3. **Manual testing.** Flows are checked by hand in the browser against the deployed API. There are no automated tests yet; the [production checklist](../../PRODUCTION_CHECKLIST.md) lists the first ones to add.
4. **Seed data.** `seed.js` loads doctors from `doctorslist.json` (currently empty) into MongoDB for local development.

## Environment variables (API)

| Name | Used for |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Signing access tokens |
| `REFRESH_TOKEN_SECRET` | Signing refresh tokens |
| `ALLOWED_ORIGINS` | Comma-separated CORS allow-list; also decides the cookie's `Secure` / `SameSite` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | File uploads |
| `NODE_ENV` | `development` adds stack traces to the (currently unused) error handler |
