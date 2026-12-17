import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { aiInsights } from "@/db/schema";
import { teamPulseFallback } from "@/lib/ai/fallbacks";
import {
  GEMINI_MODEL,
  generateStructuredJson,
  teamPulseResultSchema,
} from "@/lib/ai/gemini";
import type { TeamPulseResult } from "@/lib/ai/gemini";
import { buildTeamPulsePrompt } from "@/lib/ai/prompts";
import type { TeamPulseContext } from "@/lib/ai/prompts";
import { errorResponse, ok, parseJsonBody, requireSession } from "@/lib/api/response";
import {
  countReviewsForMonth,
  currentMonth,
  getLatestReviewMonth,
  getReviewsForMonths,
  listEmployees,
  previousMonth,
  round2,
} from "@/lib/data/queries";
import { teamInsightsRequestSchema } from "@/lib/validators/ai";

/**
 * POST { month?, forceRefresh? } — Team Pulse Brief for a month.
 * Cached in ai_insights; regenerated when review counts change or on force.
 * Manager only.
 */
export async function POST(request: Request) {
  try {
    await requireSession("manager");
    const raw = await parseJsonBody(request).catch(() => ({}));
    const body = teamInsightsRequestSchema.parse(raw ?? {});

    const month =
      body.month ?? (await getLatestReviewMonth()) ?? currentMonth();
    const prev = previousMonth(month);
    const sourceReviewCount =
      (await countReviewsForMonth(month)) + (await countReviewsForMonth(prev));

    const cachedRows = await db
      .select()
      .from(aiInsights)
      .where(
        and(
          eq(aiInsights.scope, "team_pulse"),
          eq(aiInsights.periodMonth, month),
        ),
      )
      .limit(1);
    const cached = cachedRows[0];

    if (!body.forceRefresh && cached && cached.sourceReviewCount === sourceReviewCount) {
      const parsed = teamPulseResultSchema.safeParse(cached.payload);
      if (parsed.success) {
        const source =
          (cached.payload as { source?: string }).source === "fallback"
            ? "fallback"
            : "gemini";
        return ok({ ...parsed.data, source, cached: true });
      }
    }

    // Build grounded context from real reviews.
    const [employees, monthReviews, prevReviews] = await Promise.all([
      listEmployees(),
      getReviewsForMonths([month]),
      getReviewsForMonths([prev]),
    ]);
    const employeeById = new Map(employees.map((e) => [e.id, e]));
    const prevByEmployee = new Map(prevReviews.map((r) => [r.employeeId, r]));
    const avgOf = (values: number[]) =>
      values.length === 0
        ? null
        : round2(values.reduce((s, v) => s + v, 0) / values.length);

    const ctx: TeamPulseContext = {
      month,
      previousMonth: prev,
      reviewedCount: monthReviews.length,
      teamAverages: {
        outputQuality: avgOf(monthReviews.map((r) => r.outputQuality)),
        attendance: avgOf(monthReviews.map((r) => r.attendance)),
        teamwork: avgOf(monthReviews.map((r) => r.teamwork)),
        overall: avgOf(monthReviews.map((r) => r.overallScore)),
      },
      employees: monthReviews.flatMap((r) => {
        const emp = employeeById.get(r.employeeId);
        if (!emp) return [];
        const previous = prevByEmployee.get(r.employeeId) ?? null;
        return [
          {
            employeeId: emp.id,
            employeeName: emp.name,
            department: emp.department,
            outputQuality: r.outputQuality,
            attendance: r.attendance,
            teamwork: r.teamwork,
            overallScore: r.overallScore,
            previousOverallScore: previous ? previous.overallScore : null,
            delta: previous
              ? round2(r.overallScore - previous.overallScore)
              : null,
            comment: r.comment,
          },
        ];
      }),
    };

    let result: TeamPulseResult;
    let source: "gemini" | "fallback" = "fallback";
    try {
      result = await generateStructuredJson(
        buildTeamPulsePrompt(ctx),
        teamPulseResultSchema,
        { maxOutputTokens: 1000 },
      );
      source = "gemini";
    } catch {
      result = teamPulseFallback(ctx);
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
        scope: "team_pulse",
        targetUserId: null,
        periodMonth: month,
        payload,
        sourceReviewCount,
        model: GEMINI_MODEL,
      });
    }

    return ok({ ...result, source, cached: false });
  } catch (error) {
    return errorResponse(error);
  }
}
