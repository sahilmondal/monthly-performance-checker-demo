import { errorResponse, HttpError, ok, requireSession } from "@/lib/api/response";
import {
  currentMonth,
  getLatestReviewMonth,
  getTeamAnalytics,
  isValidMonth,
} from "@/lib/data/queries";

/**
 * GET ?month=YYYY-MM&months=6 — manager team analytics:
 * monthly trend, department breakdown, attention queue, top performers.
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

    const monthsParam = searchParams.get("months");
    const months = monthsParam ? Number(monthsParam) : 6;
    if (!Number.isInteger(months) || months < 1 || months > 12) {
      throw new HttpError("validation_error", "months must be between 1 and 12.", 400);
    }

    const result = await getTeamAnalytics(month, months);
    return ok(result);
  } catch (error) {
    return errorResponse(error);
  }
}
