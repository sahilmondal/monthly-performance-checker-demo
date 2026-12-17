import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { aiInsights, reviews } from "@/db/schema";
import { errorResponse, HttpError, ok, parseJsonBody, requireSession } from "@/lib/api/response";
import { getReviewById } from "@/lib/data/queries";
import {
  computeOverall,
  updateReviewSchema,
} from "@/lib/validators/reviews";
import { z } from "zod";

/** PATCH — refine scores/comment on an existing review. Manager only. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireSession("manager");
    const { id } = await params;
    if (!z.uuid().safeParse(id).success) {
      throw new HttpError("validation_error", "Invalid review id.", 400);
    }
    const body = updateReviewSchema.parse(await parseJsonBody(request));

    const existingRows = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, id))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) {
      throw new HttpError("not_found", "Review not found.", 404);
    }

    const merged = {
      outputQuality: body.outputQuality ?? existing.outputQuality,
      attendance: body.attendance ?? existing.attendance,
      teamwork: body.teamwork ?? existing.teamwork,
    };
    const overall = computeOverall(merged);

    await db
      .update(reviews)
      .set({
        ...merged,
        overallScore: overall.toFixed(2),
        ...(body.comment !== undefined ? { comment: body.comment } : {}),
        ...(body.aiAssisted !== undefined ? { aiAssisted: body.aiAssisted } : {}),
        updatedAt: new Date(),
      })
      .where(eq(reviews.id, id));

    // Refresh affected AI caches on next request.
    await db
      .delete(aiInsights)
      .where(
        and(
          eq(aiInsights.periodMonth, existing.reviewMonth),
          eq(aiInsights.scope, "team_pulse"),
        ),
      )
      .catch(() => undefined);
    await db
      .delete(aiInsights)
      .where(
        and(
          eq(aiInsights.scope, "employee_growth"),
          eq(aiInsights.targetUserId, existing.employeeId),
          eq(aiInsights.periodMonth, existing.reviewMonth),
        ),
      )
      .catch(() => undefined);

    const review = await getReviewById(id);
    return ok({ review, isUpdate: true });
  } catch (error) {
    return errorResponse(error);
  }
}
