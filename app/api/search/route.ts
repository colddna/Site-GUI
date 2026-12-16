// GET /api/search?q=sick+leave → JSON list of matching parts.
//
// The search box runs in the browser, but the document text lives on the
// server, so the box asks this route and shows what comes back.

import type { NextRequest } from "next/server";
import { search } from "@/lib/search";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  // Ignore absurdly long input rather than scanning the library with it.
  const results = q.length > 200 ? [] : await search(q);
  return Response.json({ results });
}
