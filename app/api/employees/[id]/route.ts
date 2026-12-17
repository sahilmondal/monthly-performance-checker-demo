import { errorResponse, HttpError, ok, requireSession } from "@/lib/api/response";
import { getEmployeeDetail } from "@/lib/data/queries";
import { z } from "zod";

/** Employee profile + full descending review history + dimension averages. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const parsed = z.uuid().safeParse(id);
    if (!parsed.success) {
      throw new HttpError("validation_error", "Invalid employee id.", 400);
    }
    if (session.role === "employee" && session.userId !== id) {
      throw new HttpError("forbidden", "You can only view your own reviews.", 403);
    }

    const detail = await getEmployeeDetail(id);
    if (!detail || detail.employee.role !== "employee") {
      throw new HttpError("not_found", "Employee not found.", 404);
    }
    return ok(detail);
  } catch (error) {
    return errorResponse(error);
  }
}
