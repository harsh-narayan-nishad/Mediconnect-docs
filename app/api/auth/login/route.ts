import { NextResponse } from "next/server";
import { pbkdf2Sync, timingSafeEqual } from "node:crypto";
import { PBKDF2_ITERATIONS, USERS } from "@/lib/auth/users";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Best-effort brute-force brake: 10 failed attempts per IP per 15 minutes (per server instance). */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;
const fails = new Map<string, { count: number; until: number }>();

function check(password: string, salt: string, hash: string): boolean {
  const got = pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, 32, "sha256");
  const want = Buffer.from(hash, "base64url");
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const f = fails.get(ip);
  if (f && f.until > now && f.count >= MAX_FAILS) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }

  let username = "", password = "";
  try {
    const body = (await req.json()) as { username?: unknown; password?: unknown };
    username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    password = typeof body.password === "string" ? body.password : "";
  } catch { /* fall through to invalid */ }

  const user = USERS.find((u) => u.username === username);
  // Always run one hash, so a wrong username takes as long as a wrong password.
  const ok = user ? check(password, user.salt, user.hash) : (check(password, "timing-dummy-salt", "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"), false);
  if (!user || !ok) {
    const cur = f && f.until > now ? f : { count: 0, until: now + WINDOW_MS };
    fails.set(ip, { count: cur.count + 1, until: cur.until });
    return NextResponse.json({ error: "Wrong username or password." }, { status: 401 });
  }
  fails.delete(ip);

  const token = await signSession({ u: user.username, n: user.name, exp: Math.floor(now / 1000) + SESSION_MAX_AGE });
  if (!token) return NextResponse.json({ error: "Sign-in is not configured on the server (AUTH_SECRET missing)." }, { status: 500 });

  const res = NextResponse.json({ ok: true, name: user.name });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}
