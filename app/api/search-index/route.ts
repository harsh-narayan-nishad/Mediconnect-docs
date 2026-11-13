import { NextResponse } from "next/server";
import { SEARCH_INDEX } from "@/lib/docs/search.generated";

/**
 * The full-text search index (every document's text). Served from here, behind the sign-in check in
 * middleware.ts, instead of a public JavaScript chunk that anyone could download without signing in.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(SEARCH_INDEX, { headers: { "Cache-Control": "private, no-store" } });
}
