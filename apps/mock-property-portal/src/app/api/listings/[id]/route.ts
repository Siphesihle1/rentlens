import { NextResponse } from "next/server";
import { getPortalListing } from "@rentlens/mock-data";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = getPortalListing(id);
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404, headers: CORS_HEADERS });
  }
  return NextResponse.json(
    { source: "property_portal", data: listing, meta: { generatedAt: new Date().toISOString() } },
    { headers: CORS_HEADERS },
  );
}
