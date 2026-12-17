import { createHmac, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Next.js 16 proxy (formerly middleware) — route protection for
 * /manager/*, /employee/*, /dashboard/* and /login/*.
 *
 * Self-contained by design: proxy files should not rely on shared modules,
 * so the cp_session HMAC verification (see lib/auth/session.ts) is inlined
 * here with the identical token format:
 * `<base64url(payload)>.<base64url(HMAC-SHA256(payloadB64))>`.
 */

const SESSION_COOKIE = "cp_session";

type SessionRole = "manager" | "employee";

function sessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    "crystal-people-dev-session-secret-change-in-prod"
  );
}

function verifySessionRole(request: NextRequest): SessionRole | null {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = createHmac("sha256", sessionSecret())
    .update(payloadB64)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as { role?: string; exp?: number };
    if (payload.role !== "manager" && payload.role !== "employee") return null;
    if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) {
      return null;
    }
    return payload.role;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const role = verifySessionRole(request);

  // Login screens stay reachable in every state so users can switch personas
  // (the login UI shows an active-session banner / switch flow itself).
  if (pathname.startsWith("/login")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/manager")) {
    if (!role) {
      return NextResponse.redirect(new URL("/login/manager", request.url));
    }
    if (role === "employee") {
      return NextResponse.redirect(new URL("/employee", request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/employee")) {
    if (!role) {
      return NextResponse.redirect(new URL("/login/employee", request.url));
    }
    if (role === "manager") {
      return NextResponse.redirect(new URL("/manager", request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/dashboard")) {
    if (!role) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.redirect(
      new URL(role === "manager" ? "/manager" : "/employee", request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/manager/:path*",
    "/employee/:path*",
    "/dashboard/:path*",
    "/login/:path*",
  ],
};
