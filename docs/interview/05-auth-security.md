# 05 · Auth and security

Authentication, authorisation and web security, answered with Mediconnect's login, tokens, CORS and the findings of its [Security audit](../research/01-security-audit.md).

## Authentication

| Question | Answer | In Mediconnect |
|---|---|---|
| How should passwords be stored? | A slow, salted hash (bcrypt/argon2); never encrypted, never plain. | `bcrypt.hash(password, 10)`. |
| What is in a JWT? | Header, payload (claims), signature; base64url, **not encrypted**. Anyone can read the payload. | `{ id, role, iat, exp }`. |
| Why access + refresh tokens? | Short-lived access tokens limit damage if stolen; a long-lived refresh token (better protected) gets new ones. | Access 30 d (too long), refresh in HttpOnly cookie. |
| How do you revoke a JWT? | Short expiry, plus a server-side check: rotate refresh tokens and store the current one (or a token version) per user. | Refresh token compared with `user.refreshToken`. |
| Where to keep the access token in the browser? | Memory is safest; `localStorage` is readable by XSS; HttpOnly cookies need CSRF protection. | `localStorage` today. |

## Authorisation

- **Authentication** = who you are; **authorisation** = what you may do.
- Mediconnect authorises by **ownership** (the appointment's doctor may answer it) — good — but some routes miss it: any doctor can upload into any patient's file; any logged-in user can request `/documents/:userId` (only allowed documents are returned, which is the right filter).
- **IDOR** (insecure direct object reference): changing an id in a URL to reach someone else's data. `GET /api/users/users/:id` is public by design but exposes DOB: an IDOR-shaped leak.

## Web security

| Topic | Key point | In Mediconnect |
|---|---|---|
| CORS | The browser enforces it; servers declare allowed origins. Not an auth mechanism. | Allow-list from `ALLOWED_ORIGINS`, `credentials: true`. |
| Cookies | `HttpOnly` (no JS), `Secure` (HTTPS only), `SameSite` (`Lax` default; `None` for cross-site, requires `Secure`). | Refresh cookie; `SameSite=None` only when the env string matches exactly. |
| CSRF | A cross-site request that carries cookies. Mitigate with `SameSite`, CSRF tokens, or not using cookies for auth. | Only the refresh route uses the cookie, and it returns a token, which an attacker's page cannot read (CORS). |
| XSS | Injected script runs as the user. React escapes text by default; danger is `dangerouslySetInnerHTML` and third-party scripts. | Tokens in `localStorage` make XSS more damaging. |
| Injection | Untrusted input interpreted as code/query. | `$regex` from user input; also guard against `{ "$gt": "" }` objects in bodies (NoSQL injection) with validation. |
| Secrets | Never in client bundles or repos. | ZEGOCLOUD secret in the client — rotate. |
| Rate limiting | Limit login attempts and expensive endpoints. | None yet. |

## OWASP Top 10 mapping

| OWASP 2021 | Mediconnect finding |
|---|---|
| A01 Broken Access Control | Doctor uploads to any patient; `accessExpiry` not enforced; public user profile |
| A02 Cryptographic Failures | Password hashes returned by public APIs |
| A04 Insecure Design | Check-then-act booking; QR with a raw id |
| A05 Security Misconfiguration | Cookie flags tied to an env string; no `helmet` |
| A07 Identification and Authentication Failures | 30-day access token; no rate limit; no server logout |
| A08 Software and Data Integrity | Secret in the client bundle |

## Questions to practise

1. *Walk me through what happens when the access token expires.* (401 → `authFetch` → refresh with cookie → compare with DB → new token → retry once → else logout.)
2. *How would you design sharing a medical record with a doctor for 7 days?* (Grant row with `expiresAt`; signed URL per view after checking the grant; revoke; audit log.)
3. *What is wrong with returning `user` from login?* (It includes the hash and refresh token; use a `toJSON` transform.)
4. *How do you keep a third-party API secret safe in a SPA?* (You can't in the client; mint short-lived tokens on your server.)
