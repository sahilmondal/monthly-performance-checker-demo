import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { aiInsights } from "@/db/schema";
import { growthFallback } from "@/lib/ai/fallbacks";
import {
  GEMINI_MODEL,
  generateStructuredJson,
  growthBriefResultSchema,
} from "@/lib/ai/gemini";
import type { GrowthBriefResult } from "@/lib/ai/gemini";
import { buildGrowthPrompt } from "@/lib/ai/prompts";
import { errorResponse, HttpError, ok, parseJsonBody, requireSession } from "@/lib/api/response";
import {
  currentMonth,
  getEmployeeReviews,
  getUserById,
} from "@/lib/data/queries";
import { employeeSummaryRequestSchema } from "@/lib/validators/ai";

/**
 * POST { employeeId?, forceRefresh? } — Personal Growth Brief.
 * Employees always resolve to their own id; managers may inspect any employee.
 * Cached in ai_insights keyed by (employee, latest review month).
 */
export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const raw = await parseJsonBody(request).catch(() => ({}));
    const body = employeeSummaryRequestSchema.parse(raw ?? {});

    const employeeId =
      session.role === "employee" ? session.userId : body.employeeId;
    if (!employeeId) {
      throw new HttpError("validation_error", "employeeId is required.", 400);
    }

    const employee = await getUserById(employeeId);
    if (!employee) {
      throw new HttpError("not_found", "Employee not found.", 404);
    }
    if (employee.role !== "employee") {
      throw new HttpError("invalid_employee", "Growth briefs are for employees.", 422);
    }

    const reviewsDesc = await getEmployeeReviews(employeeId);
    const periodMonth = reviewsDesc[0]?.reviewMonth ?? currentMonth();
    const sourceReviewCount = reviewsDesc.length;

    const cachedRows = await db
      .select()
      .from(aiInsights)
      .where(
        and(
          eq(aiInsights.scope, "employee_growth"),
          eq(aiInsights.targetUserId, employeeId),
          eq(aiInsights.periodMonth, periodMonth),
        ),
      )
      .limit(1);
    const cached = cachedRows[0];

    if (!body.forceRefresh && cached && cached.sourceReviewCount === sourceReviewCount) {
      const parsed = growthBriefResultSchema.safeParse(cached.payload);
      if (parsed.success) {
        const source =
          (cached.payload as { source?: string }).source === "fallback"
            ? "fallback"
            : "gemini";
        return ok({
          ...parsed.data,
          source,
          cached: true,
          employeeId,
          periodMonth,
        });
      }
    }

    const reviewsAsc = [...reviewsDesc].reverse();
    const employeeCtx = {
      id: employee.id,
      name: employee.name,
      jobTitle: employee.jobTitle,
      department: employee.department,
    };

    let result: GrowthBriefResult;
    let source: "gemini" | "fallback" = "fallback";
    try {
      result = await generateStructuredJson(
        buildGrowthPrompt({ employee: employeeCtx, reviews: reviewsAsc }),
        growthBriefResultSchema,
        { maxOutputTokens: 900 },
      );
      source = "gemini";
    } catch {
      result = growthFallback({ employee: employeeCtx, reviews: reviewsAsc });
    }

    const payload = { ...result, source };
    if (cached) {
      await db
        .update(aiInsights)
        .set({
          payload,
          sourceReviewCount,
          model: GEMINI_MODEL,
          generatedAt: new Date(),
        })
        .where(eq(aiInsights.id, cached.id));
    } else {
      await db.insert(aiInsights).values({
        scope: "employee_growth",
        targetUserId: employeeId,
        periodMonth,
        payload,
        sourceReviewCount,
        model: GEMINI_MODEL,
      });
    }

    return ok({
      ...result,
      source,
      cached: false,
      employeeId,
      periodMonth,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
