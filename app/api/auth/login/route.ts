import { NextResponse } from "next/server";
import { USERS } from "@/lib/auth/users";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Username / password sign-in. The password is checked by the Pacewise backend (it stores the credentials);
 * the docs only let in the team accounts listed in lib/auth/users.ts, matched by the Pacewise username the
 * backend returns (so signing in with the account's email works too).
 */
const PACEWISE_API_URL = (process.env.PACEWISE_API_URL || "https://pacewise-backend-o4qu.onrender.com/api/v1").replace(/\/+$/, "");
// Render's free tier sleeps when idle; the first request can take close to a minute to wake it.
const BACKEND_TIMEOUT_MS = 60_000;

/* Best-effort brute-force brake: 10 failed attempts per IP per 15 minutes (per server instance). */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;
const fails = new Map<string, { count: number; until: number }>();

type PacewiseLogin = { user?: { username?: string }; refreshToken?: string };

/** The docs keep their own session, so the Pacewise session this sign-in created is revoked straight away. */
function revoke(refreshToken: string | undefined) {
  if (!refreshToken) return;
  fetch(`${PACEWISE_API_URL}/auth/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  }).catch(() => {});
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const f = fails.get(ip);
  if (f && f.until > now && f.count >= MAX_FAILS) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }
  const fail = () => {
    const cur = f && f.until > now ? f : { count: 0, until: now + WINDOW_MS };
    fails.set(ip, { count: cur.count + 1, until: cur.until });
    return NextResponse.json({ error: "Wrong username or password." }, { status: 401 });
  };

  let username = "", password = "";
  try {
    const body = (await req.json()) as { username?: unknown; password?: unknown };
    username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    password = typeof body.password === "string" ? body.password : "";
  } catch { /* fall through to invalid */ }
  if (!username || !password) return fail();

  let res: Response;
  try {
    res = await fetch(`${PACEWISE_API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: username, password, device: "web" }),
      cache: "no-store",
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
  } catch {
    return NextResponse.json({ error: "The sign-in service is not reachable. Try again in a minute." }, { status: 503 });
  }
  if (res.status === 400 || res.status === 401 || res.status === 404) return fail();
  if (res.status === 429) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  if (res.status === 403) {
    // the account exists but Pacewise refuses it for now (e.g. e-mail not verified, awaiting approval): show why
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    return NextResponse.json({ error: body.error?.message || "This account cannot sign in yet." }, { status: 403 });
  }
  if (!res.ok) return NextResponse.json({ error: "The sign-in service had a problem. Try again in a minute." }, { status: 502 });

  const data = (await res.json().catch(() => ({}))) as PacewiseLogin;
  revoke(data.refreshToken);
  const user = USERS.find((u) => u.username === data.user?.username?.toLowerCase());
  if (!user) return NextResponse.json({ error: "This account does not have access to the Mediconnect docs." }, { status: 403 });
  fails.delete(ip);

  const token = await signSession({ u: user.username, n: user.name, exp: Math.floor(now / 1000) + SESSION_MAX_AGE });
  if (!token) return NextResponse.json({ error: "Sign-in is not configured on the server (AUTH_SECRET missing)." }, { status: 500 });

  const out = NextResponse.json({ ok: true, name: user.name });
  out.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return out;
}
