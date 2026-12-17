import { errorResponse, ok } from "@/lib/api/response";
import { clearSessionCookie } from "@/lib/auth/session";

export async function POST() {
  try {
    await clearSessionCookie();
    return ok({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
