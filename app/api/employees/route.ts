import { errorResponse, HttpError, ok, requireSession } from "@/lib/api/response";
import {
  currentMonth,
  getEmployeeRoster,
  getLatestReviewMonth,
  isValidMonth,
} from "@/lib/data/queries";
import type { RosterFilters } from "@/lib/data/queries";

/**
 * Manager roster for a month: 20 employees with current review (or pending),
 * previous-month overall + delta, and roster-wide summary counts.
 * Query: ?month=YYYY-MM&department=&search=&status=reviewed|pending
 */
export async function GET(request: Request) {
  try {
    await requireSession("manager");

    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month");
    if (monthParam && !isValidMonth(monthParam)) {
      throw new HttpError("validation_error", "month must use YYYY-MM format.", 400);
    }
    const month =
      monthParam ?? (await getLatestReviewMonth()) ?? currentMonth();

    const statusParam = searchParams.get("status");
    if (statusParam && !["reviewed", "pending", "all"].includes(statusParam)) {
      throw new HttpError(
        "validation_error",
        "status must be reviewed, pending, or all.",
        400,
      );
    }

    const filters: RosterFilters = {};
    const department = searchParams.get("department");
    if (department) filters.department = department;
    const search = searchParams.get("search");
    if (search) filters.search = search;
    if (statusParam === "reviewed" || statusParam === "pending") {
      filters.status = statusParam;
    }

    const result = await getEmployeeRoster(month, filters);
    return ok(result);
  } catch (error) {
    return errorResponse(error);
  }
}
