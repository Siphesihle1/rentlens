import { NextRequest, NextResponse } from "next/server";
import { LOGOUT_MUTATION } from "@/lib/graphql-documents";
import { serverGraphql } from "@/lib/server-graphql";

const SESSION_COOKIE = "rentlens_session";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    // Revoke the session server-side; ignore errors because the local cookie is cleared regardless.
    await serverGraphql(LOGOUT_MUTATION, {}, { token });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
