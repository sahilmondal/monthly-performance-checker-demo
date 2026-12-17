import {
  errorResponse,
  HttpError,
  ok,
  parseJsonBody,
  requireSession,
} from "@/lib/api/response";
import {
  currentMonth,
  getEmployeeRoster,
  getLatestReviewMonth,
  getNextEmployeeCode,
  getUserByEmail,
  getUserByEmployeeCode,
  insertEmployee,
  isValidMonth,
  toEmployeeDTO,
} from "@/lib/data/queries";
import type { RosterFilters } from "@/lib/data/queries";
import {
  computeAvatarInitials,
  createEmployeeSchema,
} from "@/lib/validators/employees";

const DEFAULT_DEMO_PASSCODE = "crystal2026";

/**
 * Manager roster for a month: employees with current review (or pending),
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

/**
 * POST — create a new employee under the authenticated manager.
 * Returns 201 with `{ employee }`.
 */
export async function POST(request: Request) {
  try {
    const session = await requireSession("manager");
    const body = createEmployeeSchema.parse(await parseJsonBody(request));

    const existingEmail = await getUserByEmail(body.email);
    if (existingEmail) {
      throw new HttpError(
        "conflict",
        "A team member with that work email already exists.",
        409,
        { email: ["This work email is already registered."] },
      );
    }

    const employeeCode = body.employeeCode ?? (await getNextEmployeeCode());
    const existingCode = await getUserByEmployeeCode(employeeCode);
    if (existingCode) {
      throw new HttpError(
        "conflict",
        "That employee code is already assigned.",
        409,
        { employeeCode: ["This employee code is already in use."] },
      );
    }

    try {
      const created = await insertEmployee({
        employeeCode,
        name: body.name,
        email: body.email,
        department: body.department,
        jobTitle: body.jobTitle,
        managerId: session.userId,
        avatarInitials: computeAvatarInitials(body.name),
        demoPasscode: body.passcode ?? DEFAULT_DEMO_PASSCODE,
        joinedAt: body.joinedAt ? new Date(body.joinedAt) : undefined,
      });

      return ok({ employee: toEmployeeDTO(created) }, 201);
    } catch (err) {
      const pgCode =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: unknown }).code)
          : null;
      if (pgCode === "23505") {
        throw new HttpError(
          "conflict",
          "A team member with that email or employee code already exists.",
          409,
        );
      }
      throw err;
    }
  } catch (error) {
    return errorResponse(error);
  }
}
