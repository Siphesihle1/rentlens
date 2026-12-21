import { NextResponse } from "next/server";
import { getVideoPost } from "@rentlens/mock-data";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = getVideoPost(id);
  if (!post) {
    return NextResponse.json({ error: "Video not found" }, { status: 404, headers: CORS_HEADERS });
  }
  return NextResponse.json(
    { source: "video_content_app", data: post, meta: { generatedAt: new Date().toISOString() } },
    { headers: CORS_HEADERS },
  );
}
