# Mediconnect docs

The engineering documentation site for Mediconnect, built with Next.js 14 using the same docs engine and design as the Pacewise notes (menu, search, English / हिन्दी toggle, Mermaid diagrams, highlighted code blocks, section rail, light/dark theme).

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # static build of every page
npm start
```

`predev` / `prebuild` run `scripts/build-docs.mjs`, which bundles `docs/**/*.md` into `lib/docs/*.generated.ts` (git-ignored).

## Add or edit a document

- Put `name.md` in the right folder under `docs/`; the first `# Heading` is its title.
- Add `name.hi.md` next to it for the Hindi version. Keep the same headings in the same order so `#section` links work in both languages.
- Link other docs with relative paths (`../architecture/README.md`); they become site links.
- Fenced code can carry a caption: ```` ```js title="path/to/file.js" principle="Idea it shows" ````.
- ```` ```mermaid ```` blocks become interactive diagrams.

## Sections and folders

| Menu section | Folder |
|---|---|
| Syllabus: Core CSE, Overview, Methodologies, Challenges, System Design, Insights | `docs/syllabus/` |
| Documents: Project docs | `docs/*.md` |
| Documents: Architecture | `docs/architecture/` |
| Documents: Booking engine engineering | `docs/booking-engine/` |
| Documents: Leadership principles | `docs/leadership-principles/` |
| Documents: Case studies | `docs/system-design/` |
| Research | `docs/research/` |
| Interview prep | `docs/interview/` |

Folder names and their Hindi labels live in `lib/docs/library.ts` and `lib/docs/i18n.ts`. The Core CSE notes on the home page are in `lib/notesContent.ts` / `lib/notesContentHi.ts`. Brand name and app link: `lib/brand.ts`.

## Sign-in

Only four accounts can open the docs (Aman Jain, Keerti Agarwal, Harsh Narayan Nishad, Prasoon Priya Rawat); there is no sign-up.

- `lib/auth/users.ts` holds each username with a salted PBKDF2-SHA256 hash. Plain passwords are never stored in the repo.
- `POST /api/auth/login` checks the password on the server and sets an HttpOnly, signed session cookie (7 days). Failed attempts are rate-limited per IP.
- `middleware.ts` checks that cookie on every page and API request; without it, pages redirect to `/login` and APIs return 401. The search index is served by `/api/search-index` behind the same check.
- **`AUTH_SECRET`** (32+ random characters) signs the cookie. It is in `.env.local` for local runs. Without it nobody can sign in (the site fails closed).

To change a password or add a person, generate a new salt and hash and replace that user's entry:

```bash
node -e 'const c=require("crypto");const s=c.randomBytes(16).toString("base64url");console.log({salt:s,hash:c.pbkdf2Sync(process.argv[1],s,210000,32,"sha256").toString("base64url")})' "NEW-PASSWORD"
```

Changing `AUTH_SECRET` signs everyone out.

### Google SSO

"Continue with Google" (same button as Pacewise) signs in one of the same four users, matched by their Google email. Set:

- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`: Google Cloud Console → APIs & Services → Credentials → OAuth client ID → Web application. Add `http://localhost:3000` and the Vercel domain under **Authorized JavaScript origins**.
- `DOCS_GOOGLE_ACCOUNTS`: `email:username` pairs, e.g. `someone@gmail.com:aman.jain,other@gmail.com:keerti.agarwal`. Kept in the environment so the emails are not in the repo.

`POST /api/auth/google` asks Google to verify the ID token, checks it was issued for this client ID to a verified email on that list, then sets the same session cookie as a password sign-in. Until the client ID is set, the button explains that Google sign-in is not set up. "Continue with Microsoft" is a placeholder, as in Pacewise.

## Deploy (Vercel)

Import the repository, set **Root Directory** to `mediconnect-docs`, keep the Next.js preset, and add the environment variable **`AUTH_SECRET`** (plus `NEXT_PUBLIC_GOOGLE_CLIENT_ID` and `DOCS_GOOGLE_ACCOUNTS` for Google SSO) (Project → Settings → Environment Variables; generate one with `openssl rand -base64 32`).
