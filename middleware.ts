import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session";

/**
 * Every page and API route needs a valid signed session, except the sign-in page and the sign-in API.
 * Pages redirect to /login?next=…; API calls get 401. Static framework files are excluded by the matcher.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const open = pathname === "/login" || pathname === "/api/auth/login" || pathname === "/api/auth/google" || pathname === "/api/auth/logout";
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if (open) {
    // Already signed in: the sign-in page is not needed.
    if (session && pathname === "/login") return NextResponse.redirect(new URL("/", req.url));
    return NextResponse.next();
  }
  if (session) {
    const res = NextResponse.next();
    res.headers.set("Cache-Control", "private, no-store"); // never let a shared cache keep a signed-in page
    return res;
  }
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const url = new URL("/login", req.url);
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except Next's own static files, the favicons and public images (the logo shown on the sign-in page).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.svg|images/).*)"],
};
