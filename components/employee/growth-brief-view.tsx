"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  CheckmarkCircle02Icon,
  Loading03Icon,
  MinusSignIcon,
  RefreshIcon,
  SparklesIcon,
  Target01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import { CRYSTAL_EASE } from "@/components/motion/primitives";
import {
  postJson,
  type EmployeeGrowthBrief,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

const TRAJECTORY_STYLES: Record<
  EmployeeGrowthBrief["trajectoryLabel"],
  { classes: string; icon: typeof ArrowUp01Icon }
> = {
  Rising: {
    classes: "border-score-exceptional/30 bg-score-exceptional/10 text-score-exceptional",
    icon: ArrowUp01Icon,
  },
  "Steady High": {
    classes: "border-score-strong/30 bg-score-strong/10 text-score-strong",
    icon: CheckmarkCircle02Icon,
  },
  Recovering: {
    classes: "border-score-watch/35 bg-score-watch/10 text-score-watch",
    icon: ArrowUp01Icon,
  },
  "Needs Focus": {
    classes: "border-score-critical/30 bg-score-critical/10 text-score-critical",
    icon: ArrowDown01Icon,
  },
};

const DIMENSION_COLORS: Record<EmployeeGrowthBrief["microGoals"][number]["dimension"], string> = {
  "Output Quality": "var(--chart-1)",
  Attendance: "var(--chart-2)",
  Teamwork: "var(--chart-3)",
};

function normalizeBrief(data: unknown): EmployeeGrowthBrief | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const inner = ((d.brief ?? d.insight ?? d.payload ?? d.growthBrief ?? d) as Record<string, unknown>) ?? {};
  const labelRaw = String(inner.trajectoryLabel ?? inner.trajectory ?? "");
  const trajectoryLabel: EmployeeGrowthBrief["trajectoryLabel"] =
    labelRaw === "Rising" ||
    labelRaw === "Steady High" ||
    labelRaw === "Recovering" ||
    labelRaw === "Needs Focus"
      ? labelRaw
      : "Steady High";
  const goalsRaw = Array.isArray(inner.microGoals) ? inner.microGoals : Array.isArray(inner.goals) ? inner.goals : [];
  const microGoals = goalsRaw
    .map((g) => {
      const r = (g ?? {}) as Record<string, unknown>;
      const dimRaw = String(r.dimension ?? "");
      const dimension: EmployeeGrowthBrief["microGoals"][number]["dimension"] =
        dimRaw === "Attendance" || dimRaw === "Teamwork" ? dimRaw : "Output Quality";
      return {
        title: String(r.title ?? ""),
        dimension,
        actionStep: String(r.actionStep ?? r.action ?? r.description ?? ""),
      };
    })
    .filter((g) => g.title || g.actionStep)
    .slice(0, 3);
  const summary = String(inner.summary ?? "");
  if (!summary && microGoals.length === 0) return null;
  return {
    trajectoryLabel,
    summary,
    consistentStrengths: Array.isArray(inner.consistentStrengths)
      ? (inner.consistentStrengths as unknown[]).map(String)
      : Array.isArray(inner.strengths)
        ? (inner.strengths as unknown[]).map(String)
        : [],
    primaryFocusArea: String(inner.primaryFocusArea ?? inner.focusArea ?? ""),
    microGoals,
  };
}

export function GrowthBriefView({
  userId,
  userName,
  department,
}: {
  userId: string;
  userName: string;
  department: string;
}) {
  const [brief, setBrief] = React.useState<EmployeeGrowthBrief | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [source, setSource] = React.useState<string | null>(null);

  const fetchBrief = React.useCallback(
    async (forceRefresh = false): Promise<void> => {
      setError(null);
      try {
        const raw = await postJson<Record<string, unknown>>("/api/ai/employee-summary", {
          employeeId: userId,
          ...(forceRefresh ? { forceRefresh: true } : {}),
        });
        const parsed = normalizeBrief(raw);
        if (!parsed) throw new Error("No growth brief is available yet — it is generated from your saved check-ins.");
        setBrief(parsed);
        const src = (raw as Record<string, unknown>)?.source;
        setSource(src ? String(src) : null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not generate your Growth Brief.");
      }
    },
    [userId],
  );

  const regenerate = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchBrief(true);
    } finally {
      setRefreshing(false);
    }
  }, [fetchBrief]);

  // Initial load inside the effect so state only updates after the brief arrives.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await postJson<Record<string, unknown>>("/api/ai/employee-summary", {
          employeeId: userId,
        });
        if (cancelled) return;
        const parsed = normalizeBrief(raw);
        if (!parsed) throw new Error("No growth brief is available yet — it is generated from your saved check-ins.");
        setBrief(parsed);
        const src = (raw as Record<string, unknown>)?.source;
        setSource(src ? String(src) : null);
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Could not generate your Growth Brief.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const trajectory = brief ? TRAJECTORY_STYLES[brief.trajectoryLabel] : null;
  const TrajectoryIcon = trajectory?.icon ?? MinusSignIcon;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Growth Brief
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {userName} · {department} — what your recent check-ins say, and what to do next.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void regenerate()}
          disabled={loading || refreshing}
        >
          {refreshing ? (
            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
          ) : (
            <HugeiconsIcon icon={RefreshIcon} strokeWidth={2} />
          )}
          Regenerate Growth Brief
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4" aria-label="Generating your Growth Brief">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
            Reading your check-ins and drafting 30-day goals…
          </p>
          <div className="h-36 animate-pulse rounded-xl bg-muted" />
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        </div>
      ) : error && !brief ? (
        <div className="grid gap-3">
          <InlineError message={error} />
          <EmptyState
            title="Your feedback is still here"
            description="The Growth Brief needs saved check-ins to work from. Your scores and manager comments are unaffected — read them in the timeline, then try again."
            action={
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" render={<Link href="/employee/timeline" />}>
                  Open Feedback Timeline
                </Button>
                <Button size="sm" onClick={() => void regenerate()}>
                  Try again
                </Button>
              </div>
            }
          />
        </div>
      ) : brief && trajectory ? (
        <div className="grid gap-4">
          {error ? (
            <InlineError message={`Showing your last brief — regeneration failed: ${error}`} />
          ) : null}

          <Card>
            <CardContent className="grid gap-4 py-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium",
                    trajectory.classes,
                  )}
                >
                  <HugeiconsIcon icon={TrajectoryIcon} strokeWidth={2} className="size-4" />
                  {brief.trajectoryLabel}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3.5 text-primary" />
                  Personal Growth Brief
                  {source === "fallback" ? " · offline draft" : ""}
                </span>
              </div>
              <p className="max-w-[68ch] text-base leading-relaxed text-foreground/90">
                {brief.summary}
              </p>

              <div className="grid gap-4 border-t border-border pt-4 md:grid-cols-2">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Consistent strengths</h2>
                  {brief.consistentStrengths.length ? (
                    <ul className="mt-2.5 grid gap-2">
                      {brief.consistentStrengths.map((s) => (
                        <li key={s} className="flex gap-2 text-sm leading-relaxed text-foreground/85">
                          <HugeiconsIcon
                            icon={CheckmarkCircle02Icon}
                            strokeWidth={2}
                            className="mt-0.5 size-4 shrink-0 text-score-exceptional"
                          />
                          {s}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Strengths will be named here as more check-ins accumulate.
                    </p>
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Primary focus area</h2>
                  <p className="mt-2.5 max-w-[68ch] text-sm leading-relaxed text-foreground/85">
                    {brief.primaryFocusArea || "Keep doing what is working and watch the trend next month."}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div>
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
              <HugeiconsIcon icon={Target01Icon} strokeWidth={2} className="size-5 text-primary" />
              Your next 30 days — three micro-goals
            </h2>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {brief.microGoals.map((goal, i) => (
                <motion.div
                  key={`${goal.title}-${i}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: i * 0.06, ease: CRYSTAL_EASE }}
                >
                  <Card className="h-full transition-colors hover:border-primary/35">
                    <CardHeader>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="gap-1.5">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: DIMENSION_COLORS[goal.dimension] }}
                            aria-hidden
                          />
                          {goal.dimension}
                        </Badge>
                        <span className="font-mono text-xs tabular-nums text-muted-foreground">
                          Goal {i + 1}
                        </span>
                      </div>
                      <CardTitle className="mt-1">{goal.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground">{goal.actionStep}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Bring these to your next 1:1 — Priya will score against them implicitly next month,
              and the brief regenerates from the new check-in.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
