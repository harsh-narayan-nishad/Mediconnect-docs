import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_MAX_AGE, verifySession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** Who is signed in (the session cookie is HttpOnly, so the page asks here). Protected by middleware like every API. */
export async function GET() {
  const s = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!s) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  return NextResponse.json(
    { username: s.u, name: s.n, signedInAt: (s.exp - SESSION_MAX_AGE) * 1000, expiresAt: s.exp * 1000 },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
