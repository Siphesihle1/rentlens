import { NextRequest, NextResponse } from "next/server";
import { queryVideoPosts } from "@rentlens/mock-data";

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
    const result = queryVideoPosts({
      page: numberParam(params.get("page")),
      pageSize: numberParam(params.get("pageSize")),
      updatedSince: textParam(params.get("updatedSince")),
      hashtag: textParam(params.get("hashtag")),
      q: textParam(params.get("q")),
    });
    return NextResponse.json(
      {
        source: "video_content_app",
        data: result.data,
        pagination: result.pagination,
        meta: { generatedAt: new Date().toISOString() },
      },
      { headers: CORS_HEADERS },
    );
  } catch (error) {
    console.error("[mock-video] GET /api/videos failed:", error);
    return NextResponse.json({ error: "Could not load videos" }, { status: 500, headers: CORS_HEADERS });
  }
}
