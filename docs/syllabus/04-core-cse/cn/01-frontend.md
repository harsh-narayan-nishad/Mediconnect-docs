# Frontend

**Computer networks · Frontend.** How the patient app (React + Vite on Netlify) and the doctor app use the network: what leaves the browser, over which protocol, and what each choice costs.

## Where it sits

```mermaid
flowchart LR
  B["Browser<br/>patient app<br/>medconnect-user.netlify.app"]
  B -->|"HTTPS GET index.html, JS, CSS"| N["Netlify CDN<br/>static files"]
  B -->|"HTTPS JSON + Authorization: Bearer JWT"| A["Render: Express API<br/>backend-453n.onrender.com"]
  B -.->|"HTTPS + HttpOnly refreshToken cookie<br/>only /api/auth/refresh-token"| A
  B -->|"HTTPS GET images / PDFs"| C["Cloudinary CDN<br/>res.cloudinary.com"]
  B <-->|"WebSocket + WebRTC, UDP / TURN"| Z["ZEGOCLOUD<br/>video consultation"]
```

## Which call uses which protocol

| Feature | Call | Why this style |
|---|---|---|
| Load the app | `GET /` → `index.html` + hashed bundles | Static files on a CDN: cached at the edge, no server code. |
| Deep link / QR | `/#/User-page/<id>` | The part after `#` never reaches the server, so Netlify needs no rewrite rule. |
| Search doctors | `GET /api/doctors/doctors?page=&limit=15&search=&city=&specialization=&language=` (axios) | Query string = cacheable, shareable, safe to repeat. |
| Free slots | `GET /api/appointments/slots?doctorId=&date=YYYY-MM-DD` | Public `GET`; the optional Bearer token only marks "mine" slots. |
| Book | `POST /api/appointments/request` via `authFetch` | A body carries the choice; `POST` because it creates something. |
| Upload a record | `POST /api/user/dashboard/documents/upload` (`multipart/form-data`) | Binary file in one request; the API streams it on to Cloudinary. |
| Video call | ZEGOCLOUD SDK: WebSocket for signalling, WebRTC media over UDP (TURN/TCP fallback) | Real-time audio/video needs low latency; UDP drops a late packet instead of waiting. |

## Session on the wire

1. `POST /api/auth/login` with `credentials: "include"`. The response body carries `token`; the response also sets `Set-Cookie: refreshToken=…; HttpOnly`.
2. The token goes into `localStorage` and every protected call adds `Authorization: Bearer <token>`.
3. If a call returns **401**, `authFetch` calls `POST /api/auth/refresh-token` (the browser attaches the cookie), stores the new token and retries once.
4. If refresh fails, it clears storage and sends the user to `#/login`.

```js title="src/utils/authFetch.js (condensed)" principle="Retry once after a silent refresh"
const response = await fetch(BASE_URL + url, config);
if (response.status !== 401) return response;
const refreshRes = await fetch(BASE_URL + '/api/auth/refresh-token', { method: 'POST', credentials: 'include' });
if (!refreshRes.ok) throw new Error('Refresh token failed');
const { token } = await refreshRes.json();
localStorage.setItem('token', token);
return await fetch(BASE_URL + url, { ...config, headers: { ...config.headers, Authorization: `Bearer ${token}` } });
```

### Why the cookie must cross sites
The app is on `netlify.app`, the API on `onrender.com`: different sites. A cookie is only sent cross-site with `SameSite=None; Secure`, and only if the request uses `credentials: "include"` **and** the API answers with `Access-Control-Allow-Credentials: true` for that exact origin.

## Networking ideas on this page

| Idea | Where it shows up |
|---|---|
| DNS + TLS handshake | First call to the API after load; reused afterwards via keep-alive. |
| CORS preflight (`OPTIONS`) | Any call with `Authorization` or `Content-Type: application/json` is "non-simple", so the browser asks first. |
| Caching | Netlify serves hashed assets; API responses are not cached (no `Cache-Control`), so every slot lookup is fresh. |
| Latency hiding | Infinite scroll (`IntersectionObserver`) prefetches the next 15 doctors as the last card appears. |
| NAT traversal | WebRTC uses STUN to find a public address and TURN to relay when peers cannot connect directly. |

## Tradeoffs

- **Token in `localStorage`:** works across origins and survives reload, but any XSS can read it. An in-memory token plus the refresh cookie is safer.
- **Hard-coded hosts in components:** fast to write, but sign-up ended up calling a different backend. One `VITE_API_URL` fixes it.
- **No request de-duplication:** typing in the search box fires a request per keystroke (via `useEffect` on `searchTerm`). Debouncing by ~300 ms cuts calls by an order of magnitude.
