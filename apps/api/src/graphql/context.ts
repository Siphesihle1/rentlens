import { SESSION_COOKIE_NAME } from "../auth/session.js";

export interface GraphQLContext {
  readonly token: string | null;
}

/**
 * Extract a session token from a standard Web Request: either an
 * `Authorization: Bearer <token>` header or the `rentlens_session` cookie
 * (set by the Next.js BFF auth routes and forwarded by the same-origin proxy).
 */
export function extractTokenFromWebRequest(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (authorization) {
    const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
    if (match?.[1]) return match[1].trim();
  }
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = trimmed.slice(0, eqIndex).trim();
    if (name !== SESSION_COOKIE_NAME) continue;
    const rawValue = trimmed.slice(eqIndex + 1).trim();
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}
