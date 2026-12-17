import type {
  AlignmentResult,
  DraftResult,
  GrowthBriefResult,
  TeamPulseResult,
} from "./gemini";
import type {
  EmployeeContext,
  GrowthContext,
  TeamPulseContext,
} from "./prompts";
import type { Scores } from "@/lib/validators/reviews";
import type { ReviewDTO } from "@/lib/data/queries";

/**
 * Deterministic, rule-based fallbacks used when GEMINI_API_KEY is missing,
 * rate-limited, or returns unparseable output. These read only from real
 * database records — they never fabricate incidents beyond the inputs given.
 */

export const DIMENSION_LABELS: Record<
  keyof Scores,
  "Output Quality" | "Attendance" | "Teamwork"
> = {
  outputQuality: "Output Quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
};

function overallOf(scores: Scores): number {
  return Number(
    ((scores.outputQuality + scores.attendance + scores.teamwork) / 3).toFixed(2),
  );
}

function weakestDimension(scores: Scores): keyof Scores {
  const entries = Object.entries(scores) as [keyof Scores, number][];
  return entries.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
}

function strongestDimension(scores: Scores): keyof Scores {
  const entries = Object.entries(scores) as [keyof Scores, number][];
  return entries.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

function firstName(name: string): string {
  return name.split(" ")[0];
}

function cleanNotes(roughNotes: string): string {
  return roughNotes
    .replace(/[•\-–—]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function noteFragments(roughNotes: string): string[] {
  return cleanNotes(roughNotes)
    .split(/[,;.\n]/)
    .map((f) => f.trim())
    .filter((f) => f.length >= 8)
    .slice(0, 3);
}

function truncateSentences(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastPeriod = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "));
  return (lastPeriod > 60 ? cut.slice(0, lastPeriod + 1) : cut.trim()).trim();
}

/* ------------------------------------------------------------------ */
/* Review Copilot — draft                                             */
/* ------------------------------------------------------------------ */

export function draftFallback(input: {
  employee: EmployeeContext;
  scores: Scores;
  roughNotes: string;
  priorReviews: ReviewDTO[];
}): DraftResult {
  const overall = overallOf(input.scores);
  const tone: DraftResult["tone"] =
    overall >= 4 ? "commendation" : overall >= 3 ? "balanced" : "coaching";
  const name = firstName(input.employee.name);
  const notes = cleanNotes(input.roughNotes);
  const notesSentence = !notes
    ? ""
    : /^[A-Z]/.test(notes)
      ? notes
      : notes.charAt(0).toUpperCase() + notes.slice(1);
  const weak = weakestDimension(input.scores);
  const strong = strongestDimension(input.scores);
  const trend = input.priorReviews[0];
  const trendSentence =
    trend && trend.reviewMonth
      ? ` Compared with ${trend.reviewMonth} (overall ${trend.overallScore.toFixed(2)}), stay focused on ${DIMENSION_LABELS[weak].toLowerCase()} to keep the trend moving up.`
      : "";

  const openers: Record<DraftResult["tone"], string> = {
    commendation: `${name}, thank you for an outstanding month — ${DIMENSION_LABELS[strong].toLowerCase()} at ${input.scores[strong]}/5 really stood out.`,
    balanced: `${name}, solid work this month overall (${overall.toFixed(2)}/5). ${notesSentence ? `${notesSentence}.` : ""}`.trim(),
    coaching: `${name}, this month (${overall.toFixed(2)}/5) was below your usual standard, so let's be direct about where to focus. ${notesSentence ? `${notesSentence}.` : ""}`.trim(),
  };

  const closers: Record<DraftResult["tone"], string> = {
    commendation:
      " Keep that consistency going — your reliability is a real asset to the shift.",
    balanced: ` The clearest growth edge is ${DIMENSION_LABELS[weak].toLowerCase()} — small, steady attention there will lift the overall score next month.`,
    coaching:
      " Let's agree one concrete improvement for next month and review it together at the next check-in — I know you can get back on track.",
  };

  const body =
    tone === "balanced"
      ? `${openers[tone]}${closers[tone]}${trendSentence}`
      : `${openers[tone]} ${notesSentence ? `${notesSentence}.` : ""}${closers[tone]}${trendSentence}`;

  const fragments = noteFragments(input.roughNotes);
  const keyPointsIncluded =
    fragments.length > 0
      ? fragments.map((f) => `Covers manager note: "${f}"`)
      : [
          `Reflects ${DIMENSION_LABELS[strong]} score of ${input.scores[strong]}/5`,
          `Names ${DIMENSION_LABELS[weak]} as the growth focus`,
        ];

  return {
    suggestedComment: truncateSentences(body.replace(/\s+/g, " ").trim(), 450),
    tone,
    keyPointsIncluded,
  };
}

/* ------------------------------------------------------------------ */
/* Alignment guardrail                                                */
/* ------------------------------------------------------------------ */

const DIMENSION_KEYWORDS: Record<keyof Scores, RegExp> = {
  outputQuality:
    /\b(quality|error|rework|accuracy|accurate|mistake|output|work|task|check|report|paperwork|document|log|standard)\b/i,
  attendance:
    /\b(attendan|late|punctual|absen|leave|shift|arriv|present|reliab|missed|on time|tard)\b/i,
  teamwork:
    /\b(team|help|collaborat|colleague|support|handover|mentor|together|others|crew)\b/i,
};

const PRAISE_RE =
  /\b(excellent|outstanding|perfect|flawless|superb|exceptional|great|brilliant|fantastic|superb)\b/i;
const CONCERN_RE =
  /\b(unacceptable|poor|fail|concern|disappoint|must improve|needs improvement|serious|warning|below standard)\b/i;

export function alignFallback(input: {
  scores: Scores;
  draftComment: string;
}): AlignmentResult {
  const overall = overallOf(input.scores);
  const comment = input.draftComment;
  const warnings: string[] = [];
  const additions: string[] = [];

  (Object.keys(DIMENSION_LABELS) as (keyof Scores)[]).forEach((key) => {
    const score = input.scores[key];
    const mentioned = DIMENSION_KEYWORDS[key].test(comment);
    if (score <= 2 && !mentioned) {
      warnings.push(
        `${DIMENSION_LABELS[key]} is ${score}/5, but the comment never mentions it — the employee will not know this needs work.`,
      );
      additions.push(
        `On ${DIMENSION_LABELS[key].toLowerCase()}, this month was ${score}/5 and needs focused attention next month.`,
      );
    }
  });

  if (overall <= 2.5 && PRAISE_RE.test(comment) && !CONCERN_RE.test(comment)) {
    warnings.push(
      `The overall score is ${overall.toFixed(2)}/5, but the comment reads as praise without naming the performance gaps.`,
    );
    additions.push(
      "Overall this month fell short of the expected standard, so the priorities above need to be the focus.",
    );
  }

  if (
    input.scores.outputQuality >= 4 &&
    input.scores.attendance >= 4 &&
    input.scores.teamwork >= 4 &&
    CONCERN_RE.test(comment) &&
    !PRAISE_RE.test(comment)
  ) {
    warnings.push(
      "All three scores are 4/5 or higher, but the comment only raises concerns — recognise the strong performance explicitly.",
    );
    additions.push(
      "Overall this was a strong month across output quality, attendance and teamwork.",
    );
  }

  if (warnings.length === 0) {
    const covered = (Object.keys(DIMENSION_LABELS) as (keyof Scores)[]).filter(
      (key) => DIMENSION_KEYWORDS[key].test(comment),
    ).length;
    return {
      aligned: true,
      confidence: covered >= 2 ? "high" : "medium",
      warning: null,
      suggestedAddition:
        covered < 3
          ? "Consider naming one specific example per dimension so the feedback is easy to act on."
          : null,
    };
  }

  return {
    aligned: false,
    confidence: "medium",
    warning: warnings[0],
    suggestedAddition: additions[0] ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Team Pulse Brief                                                   */
/* ------------------------------------------------------------------ */

const TALKING_POINTS: Record<keyof Scores, string> = {
  outputQuality:
    "Let's look at one recent piece of work together and agree what 'done right first time' looks like — which check would have caught the errors earliest?",
  attendance:
    "I want to understand what's making consistent start times hard — what would need to change for the next four weeks to be reliable?",
  teamwork:
    "Who did you lean on most this month, and where did handovers feel strained? Let's pick one handover habit to fix together.",
};

export function teamPulseFallback(ctx: TeamPulseContext): TeamPulseResult {
  const avgs = ctx.teamAverages;
  const dims = (["outputQuality", "attendance", "teamwork"] as (keyof Scores)[]).filter(
    (d) => avgs[d] !== null,
  ) as (keyof Scores)[];
  const strongest: keyof Scores =
    dims.length > 0
      ? dims.reduce((a, b) => ((avgs[b] ?? 0) > (avgs[a] ?? 0) ? b : a))
      : "teamwork";
  const watch: keyof Scores =
    dims.length > 0
      ? dims.reduce((a, b) => ((avgs[b] ?? 99) < (avgs[a] ?? 99) ? b : a))
      : "attendance";

  const flagged = [...ctx.employees]
    .filter((e) => e.overallScore < 3.2 || (e.delta !== null && e.delta <= -0.5))
    .sort((a, b) => a.overallScore - b.overallScore)
    .slice(0, 4);

  const priorityFollowUps = flagged.map((e) => {
    const lowDims = (["outputQuality", "attendance", "teamwork"] as (keyof Scores)[])
      .filter((d) => e[d] <= 2)
      .sort((a, b) => e[a] - e[b]);
    const focusDim = lowDims[0] ?? weakestDimension({
      outputQuality: e.outputQuality,
      attendance: e.attendance,
      teamwork: e.teamwork,
    });
    const reasonParts = [`Overall ${e.overallScore.toFixed(2)}/5`];
    if (e.delta !== null && e.delta <= -0.5) {
      reasonParts.push(
        `down ${Math.abs(e.delta).toFixed(2)} vs ${ctx.previousMonth}`,
      );
    }
    reasonParts.push(
      `${DIMENSION_LABELS[focusDim]} ${e[focusDim]}/5 is the lowest dimension`,
    );
    return {
      employeeId: e.employeeId,
      employeeName: e.employeeName,
      department: e.department,
      reason: reasonParts.join("; ") + ".",
      suggestedTalkingPoint: TALKING_POINTS[focusDim],
    };
  });

  const top = [...ctx.employees].sort((a, b) => b.overallScore - a.overallScore)[0];
  const headline =
    ctx.reviewedCount === 0
      ? `No reviews recorded for ${ctx.month} yet — the Team Pulse will populate once check-ins begin.`
      : `${ctx.reviewedCount} check-ins completed for ${ctx.month} with a team overall of ${avgs.overall?.toFixed(2) ?? "n/a"}/5; ${DIMENSION_LABELS[watch]} is the dimension to watch.`;
  const teamWin = top
    ? `${top.employeeName} (${top.department}) led the month at ${top.overallScore.toFixed(2)}/5 overall — a useful standard for the team to learn from.`
    : "All reviews are pending for this month; the first completed check-ins will surface the month's highlights.";

  return {
    headline,
    strongestDimension: strongest,
    watchDimension: watch,
    priorityFollowUps,
    teamWin,
    recommendedAction: `This month, run ${watch === "attendance" ? "a short punctuality reset at the morning muster (start-time expectations + cover protocol)" : watch === "outputQuality" ? "a 15-minute checklist refresher at shift handover (pre-trip/first-piece checks before sign-off)" : "a buddy-handover pairing for the busiest dock window so handovers stop dropping tasks"}.`,
  };
}

/* ------------------------------------------------------------------ */
/* Personal Growth Brief                                              */
/* ------------------------------------------------------------------ */

const MICRO_GOALS: Record<
  keyof Scores,
  { title: string; actionStep: string }[]
> = {
  outputQuality: [
    {
      title: "First-piece self-check",
      actionStep:
        "Before signing off your first task each shift, re-check it against the standard checklist and note any correction in the log — aim for zero rework requests this month.",
    },
    {
      title: "Close every job card same-day",
      actionStep:
        "Complete documentation for each job before leaving the floor; review open items with your manager every Friday until the backlog is zero for two straight weeks.",
    },
  ],
  attendance: [
    {
      title: "Two-week on-time streak",
      actionStep:
        "Arrive 10 minutes before shift start for the next 10 shifts and log your arrival time; if a delay is unavoidable, message your manager before the shift begins.",
    },
    {
      title: "Planned-leave visibility",
      actionStep:
        "Raise any leave or shift-swap need at least one week ahead and help arrange cover — zero unplanned absences this month.",
    },
  ],
  teamwork: [
    {
      title: "Structured handover habit",
      actionStep:
        "End every shift with a 3-point written handover (done / pending / watch-outs) shared with the incoming colleague — no verbal-only handovers for 30 days.",
    },
    {
      title: "Offer one help action daily",
      actionStep:
        "Volunteer for one teammate support task per shift (cover a check, share a tool, assist a lift) and note it in the shift log.",
    },
  ],
};

export function growthFallback(ctx: GrowthContext): GrowthBriefResult {
  const { employee, reviews } = ctx;
  const name = firstName(employee.name);

  if (reviews.length === 0) {
    return {
      trajectoryLabel: "Needs Focus",
      summary: `${name} has no recorded monthly check-ins yet, so there is no performance history to analyse. The first review will set the baseline for growth goals.`,
      consistentStrengths: [
        "Baseline not yet established — first check-in will identify strengths",
      ],
      primaryFocusArea:
        "Establish a review baseline by completing the first monthly check-in with specific examples.",
      microGoals: [
        {
          title: "Prepare first-month examples",
          actionStep:
            "Before the first check-in, note three concrete examples of your work (dock checks, logs, handovers) to discuss with your manager.",
          dimension: "Output Quality",
        },
        {
          title: "Perfect start-of-shift routine",
          actionStep:
            "Arrive 10 minutes early for every shift this month and complete the start-of-shift checklist before the first task.",
          dimension: "Attendance",
        },
        {
          title: "Introduce yourself to shift partners",
          actionStep:
            "Learn the names and roles of everyone on your shift this month and attend every handover briefing.",
          dimension: "Teamwork",
        },
      ],
    };
  }

  const first = reviews[0];
  const last = reviews[reviews.length - 1];
  const minOverall = Math.min(...reviews.map((r) => r.overallScore));
  const trend = last.overallScore - first.overallScore;
  const trajectoryLabel: GrowthBriefResult["trajectoryLabel"] =
    last.overallScore >= 4.3 && trend >= -0.2
      ? "Steady High"
      : trend >= 0.5
        ? "Rising"
        : minOverall < first.overallScore - 0.3 && last.overallScore >= first.overallScore
          ? "Recovering"
          : last.overallScore <= 3.2 || trend <= -0.5
            ? "Needs Focus"
            : trend > 0
              ? "Rising"
              : "Needs Focus";

  const dimAvg = (key: keyof Scores) =>
    reviews.reduce((s, r) => s + r[key], 0) / reviews.length;
  const sortedDims = (["outputQuality", "attendance", "teamwork"] as (keyof Scores)[]).sort(
    (a, b) => dimAvg(b) - dimAvg(a),
  );
  const focusDim = sortedDims[sortedDims.length - 1];
  const strongDim = sortedDims[0];

  const strengthPhrases: Record<keyof Scores, string> = {
    outputQuality:
      "Output quality is your most consistent strength — manager comments repeatedly credit accurate, complete work.",
    attendance:
      "Attendance and reliability stand out — you are consistently present and on time when the team plans around you.",
    teamwork:
      "Teamwork is a clear strength — colleagues and managers note how often you help, cover, and hand over well.",
  };

  const focusPhrases: Record<keyof Scores, string> = {
    outputQuality: `Output Quality (averaging ${dimAvg("outputQuality").toFixed(1)}/5) is the clearest lever — accuracy and first-time completeness are where the next gain is.`,
    attendance: `Attendance (averaging ${dimAvg("attendance").toFixed(1)}/5) is the priority — reliable presence is what unlocks the next overall level.`,
    teamwork: `Teamwork (averaging ${dimAvg("teamwork").toFixed(1)}/5) is the focus — stronger handovers and collaboration will lift the whole picture.`,
  };

  const goals = MICRO_GOALS[focusDim];
  const otherDim = sortedDims[1];
  const microGoals: GrowthBriefResult["microGoals"] = [
    { title: goals[0].title, dimension: DIMENSION_LABELS[focusDim], actionStep: goals[0].actionStep },
    { title: goals[1].title, dimension: DIMENSION_LABELS[focusDim], actionStep: goals[1].actionStep },
    {
      title: MICRO_GOALS[otherDim][0].title,
      dimension: DIMENSION_LABELS[otherDim],
      actionStep: MICRO_GOALS[otherDim][0].actionStep,
    },
  ];

  return {
    trajectoryLabel,
    summary: `${name}'s overall moved from ${first.overallScore.toFixed(2)} (${first.reviewMonth}) to ${last.overallScore.toFixed(2)} (${last.reviewMonth}). ${strengthPhrases[strongDim]} The next step is to lift ${DIMENSION_LABELS[focusDim].toLowerCase()}.`,
    consistentStrengths: [
      strengthPhrases[strongDim],
      `Recent form: ${last.reviewMonth} scored Output Quality ${last.outputQuality}/5, Attendance ${last.attendance}/5, Teamwork ${last.teamwork}/5.`,
    ],
    primaryFocusArea: focusPhrases[focusDim],
    microGoals,
  };
}
