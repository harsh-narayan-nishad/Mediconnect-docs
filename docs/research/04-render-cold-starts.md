# Render cold starts

**Question:** Why does the first doctor search of the morning take many seconds, while the rest are fast?

## Findings

- The API runs on **Render's free web service** (`backend-453n.onrender.com`). Free services **spin down after a period without traffic** and spin up on the next request.
- A cold start includes: starting the container, `npm`-installed Node booting, `dotenv`, importing Mongoose/Cloudinary, then `mongoose.connect` to Atlas (DNS SRV lookup + TLS + auth). Only after that does `app.listen(5000)` run.
- The patient app has no special state for this: a skeleton loader spins, and if the user gives up, the next attempt is fast, so the problem looks random.
- `authFetch`'s refresh call can also hit a cold instance, making a token refresh look like a hang.

## Options

| Option | Cost | Effect | Notes |
|---|---|---|---|
| Paid always-on instance | Monthly fee | No cold starts | Simplest, and needed anyway for real users |
| Keep-warm ping (cron every ~10 min in clinic hours) | Free | Fewer cold starts | Against the spirit of the free tier; may not be allowed; still cold at night |
| Better UX | Free | Users understand the wait | "Waking the server…" message after 3 s; retry automatically |
| Start listening before DB connect, report readiness | Free | Faster first byte; health check can say "starting" | Requests needing the DB must wait or fail clearly |
| Move static data (doctor list) to the CDN | Free | Search works while the API wakes | Stale data; only for public fields |

## Measurement plan

Log on the server: process start time, time to Mongo connected, time to first request served. On the client: time from first API call to response, tagged "cold" if > 5 s. Compare before and after each change.

## Decision

For demos: add the "waking the server" message and an automatic retry (free, today). For real users: move to an always-on instance; cold starts disappear and the measurement plan confirms it.
