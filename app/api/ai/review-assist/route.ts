import { alignFallback, draftFallback } from "@/lib/ai/fallbacks";
import {
  alignmentResultSchema,
  draftResultSchema,
  generateStructuredJson,
} from "@/lib/ai/gemini";
import { buildAlignPrompt, buildDraftPrompt } from "@/lib/ai/prompts";
import { errorResponse, HttpError, ok, parseJsonBody, requireSession } from "@/lib/api/response";
import { getLastReviewsBefore, getUserById } from "@/lib/data/queries";
import { reviewAssistSchema } from "@/lib/validators/ai";

/**
 * POST — Review Copilot.
 * action=draft: rough notes + scores -> polished comment (Gemini or fallback).
 * action=align_check: draft comment + scores -> alignment verdict.
 * Manager only. Response includes source: "gemini" | "fallback".
 */
export async function POST(request: Request) {
  try {
    await requireSession("manager");
    const body = reviewAssistSchema.parse(await parseJsonBody(request));

    const employee = await getUserById(body.employeeId);
    if (!employee) {
      throw new HttpError("not_found", "Employee not found.", 404);
    }
    if (employee.role !== "employee") {
      throw new HttpError("invalid_employee", "Reviews can only be written for employees.", 422);
    }

    const priorReviews = await getLastReviewsBefore(
      body.employeeId,
      body.reviewMonth,
      3,
    );
    const employeeCtx = {
      id: employee.id,
      name: employee.name,
      jobTitle: employee.jobTitle,
      department: employee.department,
    };

    if (body.action === "draft") {
      let result;
      let source: "gemini" | "fallback" = "fallback";
      try {
        result = await generateStructuredJson(
          buildDraftPrompt({
            employee: employeeCtx,
            reviewMonth: body.reviewMonth,
            scores: body.scores,
            roughNotes: body.roughNotes,
            priorReviews,
          }),
          draftResultSchema,
        );
        source = "gemini";
      } catch {
        result = draftFallback({
          employee: employeeCtx,
          scores: body.scores,
          roughNotes: body.roughNotes,
          priorReviews,
        });
      }
      return ok({ ...result, source });
    }

    let result;
    let source: "gemini" | "fallback" = "fallback";
    try {
      result = await generateStructuredJson(
        buildAlignPrompt({
          employee: employeeCtx,
          reviewMonth: body.reviewMonth,
          scores: body.scores,
          draftComment: body.draftComment,
          priorReviews,
        }),
        alignmentResultSchema,
      );
      source = "gemini";
    } catch {
      result = alignFallback({
        scores: body.scores,
        draftComment: body.draftComment,
      });
    }
    return ok({ ...result, source });
  } catch (error) {
    return errorResponse(error);
  }
}
