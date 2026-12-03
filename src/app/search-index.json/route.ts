import { buildSearchIndex } from "@/lib/search/build";

// Generated once at build time and emitted as a static file in the export.
export const dynamic = "force-static";

export function GET() {
  return Response.json(buildSearchIndex());
}
