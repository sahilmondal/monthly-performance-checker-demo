import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";
import { io } from "next/cache";

/**
 * Dummy session for Crystal People (Lite).
 *
 * Cookie `cp_session` holds `<base64url(payload)>.<base64url(hmac)>` where
 * payload is JSON: SessionUser fields + `exp` (unix seconds). HMAC-SHA256 is
 * keyed with SESSION_SECRET (dev fallback only — set a real secret in prod).
 * The same format is verified independently in proxy.ts (Next 16 proxy files
 * must stay self-contained, so the verification logic is duplicated there).
 */

export type SessionUser = {
  userId: string;
  role: "manager" | "employee";
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  avatarInitials: string;
  exp: number;
};

export const SESSION_COOKIE = "cp_session";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function sessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    "crystal-people-dev-session-secret-change-in-prod"
  );
}

function sign(payloadB64: string): string {
  return createHmac("sha256", sessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(user: Omit<SessionUser, "exp">): string {
  const payload: SessionUser = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  return `${payloadB64}.${sign(payloadB64)}`;
}

export function verifySessionToken(token: string | undefined | null): SessionUser | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = sign(payloadB64);

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as SessionUser;
    if (
      typeof payload.userId !== "string" ||
      (payload.role !== "manager" && payload.role !== "employee") ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }
    if (payload.exp * 1000 <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  await io();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function setSessionCookie(
  user: Omit<SessionUser, "exp">,
): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
