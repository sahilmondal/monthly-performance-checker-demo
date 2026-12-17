import "server-only";

import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

/**
 * Gemini client for Crystal People (Lite).
 * Model: gemini-flash-lite-latest (JSON mode + Zod validation on the server).
 * Every caller must be prepared to fall back to lib/ai/fallbacks.ts when
 * GEMINI_API_KEY is missing or the request fails.
 */

export const GEMINI_MODEL = "gemini-flash-lite-latest";

let client: GoogleGenAI | null = null;

export function hasGeminiApiKey(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key !== "your_gemini_api_key_here");
}

export function getGeminiClient(): GoogleGenAI {
  if (!hasGeminiApiKey()) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

/* ------------------------------------------------------------------ */
/* Structured-output schemas (single source of truth for AI payloads) */
/* ------------------------------------------------------------------ */

export type AiSource = "gemini" | "fallback";

export const draftResultSchema = z.object({
  suggestedComment: z.string().min(10).max(600),
  tone: z.enum(["commendation", "balanced", "coaching"]),
  keyPointsIncluded: z.array(z.string()).min(1).max(4),
});
export type DraftResult = z.infer<typeof draftResultSchema>;

export const alignmentResultSchema = z.object({
  aligned: z.boolean(),
  confidence: z.enum(["high", "medium", "low"]),
  warning: z.string().nullable(),
  suggestedAddition: z.string().nullable(),
});
export type AlignmentResult = z.infer<typeof alignmentResultSchema>;

export const dimensionKeySchema = z.enum([
  "outputQuality",
  "attendance",
  "teamwork",
]);

export const teamPulseResultSchema = z.object({
  headline: z.string().min(10).max(300),
  strongestDimension: dimensionKeySchema,
  watchDimension: dimensionKeySchema,
  priorityFollowUps: z
    .array(
      z.object({
        employeeId: z.uuid(),
        employeeName: z.string().min(1),
        department: z.string().min(1),
        reason: z.string().min(10),
        suggestedTalkingPoint: z.string().min(10),
      }),
    )
    .max(4),
  teamWin: z.string().min(10).max(300),
  recommendedAction: z.string().min(10).max(300),
});
export type TeamPulseResult = z.infer<typeof teamPulseResultSchema>;

export const growthBriefResultSchema = z.object({
  trajectoryLabel: z.enum([
    "Rising",
    "Steady High",
    "Recovering",
    "Needs Focus",
  ]),
  summary: z.string().min(20).max(500),
  consistentStrengths: z.array(z.string()).min(1).max(4),
  primaryFocusArea: z.string().min(10).max(300),
  microGoals: z
    .array(
      z.object({
        title: z.string().min(3).max(120),
        dimension: z.enum(["Output Quality", "Attendance", "Teamwork"]),
        actionStep: z.string().min(10).max(300),
      }),
    )
    .length(3),
});
export type GrowthBriefResult = z.infer<typeof growthBriefResultSchema>;

/* ------------------------------------------------------------------ */
/* Structured generation                                              */
/* ------------------------------------------------------------------ */

/**
 * Call Gemini in JSON mode and validate the reply with Zod.
 * Throws on missing key, transport errors, non-JSON output, or schema
 * mismatch — callers catch and use deterministic fallbacks.
 */
export async function generateStructuredJson<T>(
  prompt: string,
  schema: z.ZodType<T>,
  options?: { temperature?: number; maxOutputTokens?: number },
): Promise<T> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: options?.temperature ?? 0.4,
      maxOutputTokens: options?.maxOutputTokens ?? 800,
    },
  });
  const text = response.text;
  if (!text) throw new Error("Gemini returned an empty response");
  const parsed: unknown = JSON.parse(text);
  return schema.parse(parsed);
}
