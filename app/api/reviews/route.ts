import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { aiInsights, reviews } from "@/db/schema";
import { errorResponse, HttpError, ok, parseJsonBody, requireSession } from "@/lib/api/response";
import {
  getReviewById,
  getUserById,
  isValidMonth,
  listReviews,
} from "@/lib/data/queries";
import {
  computeOverall,
  createReviewSchema,
} from "@/lib/validators/reviews";
import { z } from "zod";

/** Delete stale cached AI insights affected by a review write. */
async function invalidateAiCache(employeeId: string, month: string): Promise<void> {
  await db
    .delete(aiInsights)
    .where(
      and(
        eq(aiInsights.periodMonth, month),
        eq(aiInsights.scope, "team_pulse"),
      ),
    )
    .catch(() => undefined);
  await db
    .delete(aiInsights)
    .where(
      and(
        eq(aiInsights.scope, "employee_growth"),
        eq(aiInsights.targetUserId, employeeId),
        eq(aiInsights.periodMonth, month),
      ),
    )
    .catch(() => undefined);
}

/**
 * GET ?employeeId=&month= — employees are forced to their own reviews;
 * managers may filter freely or list everything (newest month first).
 */
export async function GET(request: Request) {
  try {
    const session = await requireSession();
    const { searchParams } = new URL(request.url);
    const employeeIdParam = searchParams.get("employeeId") ?? undefined;
    const month = searchParams.get("month") ?? undefined;

    if (month && !isValidMonth(month)) {
      throw new HttpError("validation_error", "month must use YYYY-MM format.", 400);
    }
    if (employeeIdParam && !z.uuid().safeParse(employeeIdParam).success) {
      throw new HttpError("validation_error", "employeeId must be a valid id.", 400);
    }

    const employeeId =
      session.role === "employee" ? session.userId : employeeIdParam;
    const result = await listReviews({ employeeId, month });
    return ok({ reviews: result });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * POST — create or update (upsert on employeeId+reviewMonth) a monthly review.
 * Manager only. Returns 201 for a new review, 200 when refining an existing one.
 */
export async function POST(request: Request) {
  try {
    const session = await requireSession("manager");
    const body = createReviewSchema.parse(await parseJsonBody(request));

    const target = await getUserById(body.employeeId);
    if (!target) {
      throw new HttpError("not_found", "Employee not found.", 404);
    }
    if (target.role !== "employee") {
      throw new HttpError("invalid_employee", "Reviews can only be written for employees.", 422);
    }

    const existing = await db
      .select({ id: reviews.id })
      .from(reviews)
      .where(
        and(
          eq(reviews.employeeId, body.employeeId),
          eq(reviews.reviewMonth, body.reviewMonth),
        ),
      )
      .limit(1);
    const isUpdate = existing.length > 0;

    const overall = computeOverall(body);
    const [row] = await db
      .insert(reviews)
      .values({
        employeeId: body.employeeId,
        managerId: session.userId,
        reviewMonth: body.reviewMonth,
        outputQuality: body.outputQuality,
        attendance: body.attendance,
        teamwork: body.teamwork,
        overallScore: overall.toFixed(2),
        comment: body.comment,
        aiAssisted: body.aiAssisted,
      })
      .onConflictDoUpdate({
        target: [reviews.employeeId, reviews.reviewMonth],
        set: {
          managerId: session.userId,
          outputQuality: body.outputQuality,
          attendance: body.attendance,
          teamwork: body.teamwork,
          overallScore: overall.toFixed(2),
          comment: body.comment,
          aiAssisted: body.aiAssisted,
          updatedAt: new Date(),
        },
      })
      .returning({ id: reviews.id });

    await invalidateAiCache(body.employeeId, body.reviewMonth);
    const review = await getReviewById(row.id);
    return ok({ review, isUpdate }, isUpdate ? 200 : 201);
  } catch (error) {
    return errorResponse(error);
  }
}
