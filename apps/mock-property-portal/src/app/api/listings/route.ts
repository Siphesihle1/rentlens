import { NextRequest, NextResponse } from "next/server";
import { queryPortalListings } from "@rentlens/mock-data";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
};

function numberParam(value: string | null): number | undefined {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function textParam(value: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  try {
    const result = queryPortalListings({
      page: numberParam(params.get("page")),
      pageSize: numberParam(params.get("pageSize")),
      province: textParam(params.get("province")),
      municipality: textParam(params.get("municipality")),
      city: textParam(params.get("city")),
      suburb: textParam(params.get("suburb")),
      minPrice: numberParam(params.get("minPrice")),
      maxPrice: numberParam(params.get("maxPrice")),
      bedroomsMin: numberParam(params.get("bedroomsMin")),
      bedroomsMax: numberParam(params.get("bedroomsMax")),
      propertyType: textParam(params.get("propertyType")),
      updatedSince: textParam(params.get("updatedSince")),
      q: textParam(params.get("q")),
      lat: numberParam(params.get("lat")),
      lng: numberParam(params.get("lng")),
      radiusKm: numberParam(params.get("radiusKm")),
    });
    return NextResponse.json(
      {
        source: "property_portal",
        data: result.data,
        pagination: result.pagination,
        meta: { generatedAt: new Date().toISOString() },
      },
      { headers: CORS_HEADERS },
    );
  } catch (error) {
    console.error("[mock-property-portal] GET /api/listings failed:", error);
    return NextResponse.json({ error: "Could not load listings" }, { status: 500, headers: CORS_HEADERS });
  }
}
