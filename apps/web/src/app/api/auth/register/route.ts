import { NextRequest, NextResponse } from "next/server";
import { REGISTER_MUTATION } from "@/lib/graphql-documents";
import { serverGraphql } from "@/lib/server-graphql";

const SESSION_COOKIE = "rentlens_session";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
  }

  const { data, error } = await serverGraphql<{
    register?: { user: unknown; token: string; expiresAt: string };
  }>(REGISTER_MUTATION, { input: body });

  if (error || !data?.register) {
    return NextResponse.json(
      { message: error?.message ?? "Could not create your account", fields: error?.fields },
      { status: error?.status ?? 502 },
    );
  }

  const { user, token, expiresAt } = data.register;
  const response = NextResponse.json({ user }, { status: 201 });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
  return response;
}
