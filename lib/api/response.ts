import { NextResponse } from "next/server";
import type { ZodError } from "zod";

import { getSession } from "@/lib/auth/session";
import type { SessionUser } from "@/lib/auth/session";
import type { Role } from "@/lib/validators/auth";

/** HTTP error carrying an API envelope code — thrown by requireSession etc. */
export class HttpError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, string[]>;

  constructor(
    code: string,
    message: string,
    status = 400,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "HttpError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

/** Parse a JSON request body, throwing HttpError(400) on malformed JSON. */
export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError("invalid_json", "Request body must be valid JSON.", 400);
  }
}

export function fail(
  code: string,
  message: string,
  status = 400,
  details?: Record<string, string[]>,
): NextResponse {
  return NextResponse.json(
    { error: { code, message, ...(details ? { details } : {}) } },
    { status },
  );
}

/**
 * Resolve the current session or throw HttpError(401).
 * Pass roles to also enforce authorization (throws 403 on mismatch).
 */
export async function requireSession(
  roles?: Role | Role[],
): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new HttpError("unauthorized", "Please sign in to continue.", 401);
  }
  if (roles) {
    const allowed = Array.isArray(roles) ? roles : [roles];
    if (!allowed.includes(session.role)) {
      throw new HttpError(
        "forbidden",
        "You do not have access to this resource.",
        403,
      );
    }
  }
  return session;
}

export const requireRole = requireSession;

export function zodDetails(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    (details[key] ??= []).push(issue.message);
  }
  return details;
}

/** Convert any thrown error (HttpError, ZodError, unknown) to an envelope. */
export function errorResponse(error: unknown): NextResponse {
  if (error instanceof HttpError) {
    return fail(error.code, error.message, error.status, error.details);
  }
  if (error && typeof error === "object" && "issues" in error) {
    const zodError = error as ZodError;
    return fail("validation_error", "Please check the highlighted fields.", 400, zodDetails(zodError));
  }
  console.error("[api] Unhandled error:", error);
  return fail("internal_error", "Something went wrong. Please try again.", 500);
}
