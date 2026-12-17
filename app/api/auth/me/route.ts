import { errorResponse, ok, requireSession } from "@/lib/api/response";

export async function GET() {
  try {
    const user = await requireSession();
    return ok({ user });
  } catch (error) {
    return errorResponse(error);
  }
}
