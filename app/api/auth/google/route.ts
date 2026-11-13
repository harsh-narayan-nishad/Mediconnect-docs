import { NextResponse } from "next/server";
import { USERS } from "@/lib/auth/users";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * "Continue with Google". The browser gets a signed ID token from Google's own button; this route asks Google to
 * verify it, checks it was issued for this site's client ID to a verified email, and signs in only if that email is
 * one of the four team accounts listed in DOCS_GOOGLE_ACCOUNTS ("email:username,email:username,…").
 * Emails live in the environment, not in the repo.
 */
function allowedAccounts(): Map<string, string> {
  const map = new Map<string, string>();
  for (const pair of (process.env.DOCS_GOOGLE_ACCOUNTS ?? "").split(",")) {
    const [email, username] = pair.split(":").map((s) => s?.trim().toLowerCase());
    if (email && username) map.set(email, username);
  }
  return map;
}

export async function POST(req: Request) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "Google sign-in is not set up yet." }, { status: 503 });

  let credential = "";
  try {
    const body = (await req.json()) as { credential?: unknown };
    credential = typeof body.credential === "string" ? body.credential : "";
  } catch { /* invalid body */ }
  if (!credential) return NextResponse.json({ error: "Google sign-in failed." }, { status: 400 });

  // Google verifies the signature and expiry; we check audience, issuer and email.
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, { cache: "no-store" });
  if (!res.ok) return NextResponse.json({ error: "Google sign-in failed." }, { status: 401 });
  const info = (await res.json()) as { aud?: string; iss?: string; email?: string; email_verified?: string | boolean; exp?: string };
  const issuerOk = info.iss === "accounts.google.com" || info.iss === "https://accounts.google.com";
  const verified = info.email_verified === true || info.email_verified === "true";
  if (info.aud !== clientId || !issuerOk || !verified || !info.email || Number(info.exp) * 1000 < Date.now()) {
    return NextResponse.json({ error: "Google sign-in failed." }, { status: 401 });
  }

  const username = allowedAccounts().get(info.email.toLowerCase());
  const user = username ? USERS.find((u) => u.username === username) : undefined;
  if (!user) return NextResponse.json({ error: "This Google account does not have access to the Mediconnect docs." }, { status: 403 });

  const token = await signSession({ u: user.username, n: user.name, exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE });
  if (!token) return NextResponse.json({ error: "Sign-in is not configured on the server (AUTH_SECRET missing)." }, { status: 500 });

  const out = NextResponse.json({ ok: true, name: user.name });
  out.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
  return out;
}
