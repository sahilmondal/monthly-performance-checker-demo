import type { ReviewDTO } from "@/lib/data/queries";
import type { Scores } from "@/lib/validators/reviews";

/**
 * Grounded prompt builders for the four Gemini workflows.
 * Context is compact JSON (scores + short comments) to stay well within
 * token limits; every prompt demands strict JSON matching a Zod schema.
 */

export type EmployeeContext = {
  id: string;
  name: string;
  jobTitle: string;
  department: string;
};

export type TeamPulseEmployeeContext = {
  employeeId: string;
  employeeName: string;
  department: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  overallScore: number;
  previousOverallScore: number | null;
  delta: number | null;
  comment: string;
};

export type TeamPulseContext = {
  month: string;
  previousMonth: string;
  reviewedCount: number;
  teamAverages: {
    outputQuality: number | null;
    attendance: number | null;
    teamwork: number | null;
    overall: number | null;
  };
  employees: TeamPulseEmployeeContext[];
};

export type GrowthContext = {
  employee: EmployeeContext;
  reviews: ReviewDTO[]; // chronological, oldest first
};

const DIMENSION_LABELS: Record<keyof Scores, string> = {
  outputQuality: "Output Quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
};

function compactHistory(reviews: ReviewDTO[]): string {
  if (reviews.length === 0) return "No prior reviews on record.";
  return reviews
    .map(
      (r) =>
        `- ${r.reviewMonth}: Output Quality ${r.outputQuality}/5, Attendance ${r.attendance}/5, Teamwork ${r.teamwork}/5 (overall ${r.overallScore.toFixed(2)}). Manager comment: "${r.comment}"`,
    )
    .join("\n");
}

function dimensionTrends(reviews: ReviewDTO[]): string {
  if (reviews.length < 2) return "Insufficient history to describe trends.";
  const first = reviews[0];
  const last = reviews[reviews.length - 1];
  const parts = (Object.keys(DIMENSION_LABELS) as (keyof Scores)[]).map((key) => {
    const change = last[key] - first[key];
    const arrow = change > 0 ? "improved" : change < 0 ? "declined" : "held steady";
    return `${DIMENSION_LABELS[key]} ${arrow} from ${first[key]} to ${last[key]}`;
  });
  return parts.join("; ") + ".";
}

export function buildDraftPrompt(input: {
  employee: EmployeeContext;
  reviewMonth: string;
  scores: Scores;
  roughNotes: string;
  priorReviews: ReviewDTO[]; // newest first, up to 3
}): string {
  const priorChronological = [...input.priorReviews].reverse();
  const { outputQuality, attendance, teamwork } = input.scores;
  const overall = ((outputQuality + attendance + teamwork) / 3).toFixed(2);
  return [
    "You are an expert HR operations writer for Crystal Group, a cold-chain logistics company.",
    "Draft a monthly performance review comment for a manager to send to an employee.",
    "",
    `Employee: ${input.employee.name} — ${input.employee.jobTitle}, ${input.employee.department}`,
    `Review month: ${input.reviewMonth}`,
    `Scores (this month): Output Quality ${outputQuality}/5, Attendance ${attendance}/5, Teamwork ${teamwork}/5 (overall ${overall}).`,
    "",
    "Manager's rough notes (convert these into polished feedback; keep every legitimate point, add nothing invented):",
    input.roughNotes,
    "",
    "Prior reviews (for trend awareness only — do not repeat them verbatim):",
    compactHistory(priorChronological),
    dimensionTrends(priorChronological),
    "",
    "Rules:",
    "- Write 2-4 crisp, specific, constructive sentences (max 450 characters).",
    "- Reference concrete behaviours from the rough notes; never fabricate incidents, dates, or metrics.",
    "- Tone must match the scores: overall >= 4 = commendation, 3-3.9 = balanced, below 3 = coaching.",
    "- Name the weakest dimension as the growth edge without sounding punitive.",
    "- Plain professional English, second person optional. No bullet points in suggestedComment.",
    "",
    'Respond with JSON only, exactly this shape: {"suggestedComment": string, "tone": "commendation" | "balanced" | "coaching", "keyPointsIncluded": string[]}',
    "keyPointsIncluded: 2-3 short confirmations of which rough-note points were covered.",
  ].join("\n");
}

export function buildAlignPrompt(input: {
  employee: EmployeeContext;
  reviewMonth: string;
  scores: Scores;
  draftComment: string;
  priorReviews: ReviewDTO[];
}): string {
  const priorChronological = [...input.priorReviews].reverse();
  const { outputQuality, attendance, teamwork } = input.scores;
  const overall = ((outputQuality + attendance + teamwork) / 3).toFixed(2);
  return [
    "You are a fairness guardrail for monthly performance reviews at Crystal Group.",
    "Check whether a draft manager comment accurately reflects the numeric scores. Flag mismatches (praising what scored low, omitting a weak dimension entirely, or criticising what scored high).",
    "",
    `Employee: ${input.employee.name} — ${input.employee.jobTitle}, ${input.employee.department}`,
    `Review month: ${input.reviewMonth}`,
    `Scores: Output Quality ${outputQuality}/5, Attendance ${attendance}/5, Teamwork ${teamwork}/5 (overall ${overall}).`,
    "",
    "Draft comment:",
    input.draftComment,
    "",
    "Recent history (context only):",
    compactHistory(priorChronological),
    "",
    "Rules:",
    "- aligned=true only if the comment's tone and coverage match all three scores.",
    "- If !aligned, warning must name the exact dimension and scores involved in one specific sentence.",
    "- suggestedAddition: one ready-to-paste sentence that fixes the gap, or null if aligned.",
    "- confidence reflects how clear-cut the evidence in the wording is.",
    "",
    'Respond with JSON only, exactly this shape: {"aligned": boolean, "confidence": "high" | "medium" | "low", "warning": string | null, "suggestedAddition": string | null}',
  ].join("\n");
}

export function buildTeamPulsePrompt(ctx: TeamPulseContext): string {
  const employeeLines = ctx.employees
    .map(
      (e) =>
        `- ${e.employeeName} (${e.department}, id=${e.employeeId}): Output Quality ${e.outputQuality}/5, Attendance ${e.attendance}/5, Teamwork ${e.teamwork}/5, overall ${e.overallScore.toFixed(2)}` +
        (e.delta !== null
          ? `, delta vs ${ctx.previousMonth}: ${e.delta > 0 ? "+" : ""}${e.delta.toFixed(2)}`
          : ", no previous month review") +
        `. Comment: "${e.comment}"`,
    )
    .join("\n");
  const avg = ctx.teamAverages;
  return [
    "You are Crystal Group's operations analyst. Write a Team Pulse Brief for the Operations Manager after monthly check-ins.",
    "",
    `Month: ${ctx.month} (previous month: ${ctx.previousMonth}). Employees reviewed: ${ctx.reviewedCount}.`,
    `Team averages: Output Quality ${avg.outputQuality ?? "n/a"}/5, Attendance ${avg.attendance ?? "n/a"}/5, Teamwork ${avg.teamwork ?? "n/a"}/5, overall ${avg.overall ?? "n/a"}.`,
    "",
    "Reviewed employees this month:",
    employeeLines || "(none)",
    "",
    "Rules:",
    "- headline: one executive sentence summarising the team's month.",
    "- strongestDimension / watchDimension: pick from the team averages (outputQuality | attendance | teamwork).",
    "- priorityFollowUps: the 2-4 employees most needing a 1:1 (low overall < 3.2, or month-over-month drop <= -0.5). Copy employeeId, employeeName and department EXACTLY from the list above. reason must cite exact scores/deltas; suggestedTalkingPoint must be a concrete opening line for the 1:1.",
    "- teamWin: one concrete, evidenced highlight (a person, department, or dimension).",
    "- recommendedAction: one actionable team-level step for next month.",
    "- Never invent employees, scores, or incidents. If nobody needs follow-up, return an empty priorityFollowUps array.",
    "",
    'Respond with JSON only, exactly this shape: {"headline": string, "strongestDimension": "outputQuality"|"attendance"|"teamwork", "watchDimension": "outputQuality"|"attendance"|"teamwork", "priorityFollowUps": [{"employeeId": string, "employeeName": string, "department": string, "reason": string, "suggestedTalkingPoint": string}], "teamWin": string, "recommendedAction": string}',
  ].join("\n");
}

export function buildGrowthPrompt(ctx: GrowthContext): string {
  const { employee, reviews } = ctx;
  return [
    "You are a supportive performance coach for Crystal Group's cold-chain operations staff.",
    "Write a Personal Growth Brief from the employee's full manager-review history.",
    "",
    `Employee: ${employee.name} — ${employee.jobTitle}, ${employee.department}`,
    `History (${reviews.length} reviews, chronological):`,
    compactHistory(reviews),
    "",
    `Trajectory facts: ${dimensionTrends(reviews)}`,
    "",
    "Rules:",
    "- trajectoryLabel must be exactly one of: Rising | Steady High | Recovering | Needs Focus. Use Steady High only when recent overalls are >= 4.3; Rising when the trend clearly climbs; Recovering when there was a dip followed by improvement; otherwise Needs Focus.",
    "- summary: 2 sentences synthesising recent check-ins, citing the actual trend.",
    "- consistentStrengths: 2-3 strengths evidenced in manager comments (not generic praise).",
    "- primaryFocusArea: the single clearest dimension/theme to improve next, with evidence.",
    "- microGoals: exactly 3 concrete, measurable 30-day actions. Each dimension must be exactly \"Output Quality\", \"Attendance\", or \"Teamwork\". Tailor actions to cold-chain work (dock checks, temperature logs, pre-trip checks, handovers) where relevant.",
    "- Never invent incidents that are not in the comments.",
    "",
    'Respond with JSON only, exactly this shape: {"trajectoryLabel": string, "summary": string, "consistentStrengths": string[], "primaryFocusArea": string, "microGoals": [{"title": string, "dimension": string, "actionStep": string}]}',
  ].join("\n");
}
