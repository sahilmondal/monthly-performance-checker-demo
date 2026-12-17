import { z } from "zod";

import { reviewMonthSchema, scoresSchema } from "./reviews";

const aiBaseSchema = z.object({
  employeeId: z.uuid("Employee is required."),
  reviewMonth: reviewMonthSchema,
  scores: scoresSchema,
});

export const reviewAssistDraftSchema = aiBaseSchema.extend({
  action: z.literal("draft"),
  roughNotes: z
    .string()
    .trim()
    .min(5, "Add a few rough notes for the copilot to work from.")
    .max(500, "Rough notes are too long (500 characters max)."),
  draftComment: z.string().optional(),
});

export const reviewAssistAlignSchema = aiBaseSchema.extend({
  action: z.literal("align_check"),
  draftComment: z
    .string()
    .trim()
    .min(10, "Write a draft comment first, then check alignment.")
    .max(2000),
  roughNotes: z.string().optional(),
});

export const reviewAssistSchema = z.discriminatedUnion("action", [
  reviewAssistDraftSchema,
  reviewAssistAlignSchema,
]);

export const teamInsightsRequestSchema = z.object({
  month: reviewMonthSchema.optional(),
  forceRefresh: z.boolean().optional().default(false),
});

export const employeeSummaryRequestSchema = z.object({
  employeeId: z.uuid().optional(),
  forceRefresh: z.boolean().optional().default(false),
});

export type ReviewAssistBody = z.infer<typeof reviewAssistSchema>;
export type ReviewAssistDraftBody = z.infer<typeof reviewAssistDraftSchema>;
export type ReviewAssistAlignBody = z.infer<typeof reviewAssistAlignSchema>;
export type TeamInsightsBody = z.infer<typeof teamInsightsRequestSchema>;
export type EmployeeSummaryBody = z.infer<typeof employeeSummaryRequestSchema>;
