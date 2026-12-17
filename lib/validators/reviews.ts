import { z } from "zod";

export const reviewMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM format.");

export const scoreSchema = z
  .number({ message: "Score must be a number between 1 and 5." })
  .int("Score must be a whole number.")
  .min(1, "Score must be at least 1.")
  .max(5, "Score must be at most 5.");

export const scoresSchema = z.object({
  outputQuality: scoreSchema,
  attendance: scoreSchema,
  teamwork: scoreSchema,
});

export const reviewCommentSchema = z
  .string()
  .trim()
  .min(10, "Please write at least 10 characters of feedback.")
  .max(2000, "Feedback is too long (2000 characters max).");

export const createReviewSchema = z.object({
  employeeId: z.uuid("Employee is required."),
  reviewMonth: reviewMonthSchema,
  outputQuality: scoreSchema,
  attendance: scoreSchema,
  teamwork: scoreSchema,
  comment: reviewCommentSchema,
  aiAssisted: z.boolean().optional().default(false),
});

export const updateReviewSchema = z
  .object({
    outputQuality: scoreSchema.optional(),
    attendance: scoreSchema.optional(),
    teamwork: scoreSchema.optional(),
    comment: reviewCommentSchema.optional(),
    aiAssisted: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "Nothing to update.",
  });

export const listReviewsQuerySchema = z.object({
  employeeId: z.uuid().optional(),
  month: reviewMonthSchema.optional(),
});

export type Scores = z.infer<typeof scoresSchema>;
export type CreateReviewBody = z.infer<typeof createReviewSchema>;
export type UpdateReviewBody = z.infer<typeof updateReviewSchema>;
export type ListReviewsQuery = z.infer<typeof listReviewsQuerySchema>;

/** Server-side overall score, rounded exactly like the DB numeric(3,2). */
export function computeOverall(scores: Scores): number {
  return Number(
    ((scores.outputQuality + scores.attendance + scores.teamwork) / 3).toFixed(2),
  );
}
