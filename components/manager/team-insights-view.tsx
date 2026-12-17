"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  ChevronDownIcon,
  Loading03Icon,
  RefreshIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { BAND_LABELS, ScoreBadge, bandDotClass, scoreBand } from "@/components/shared/score-badge";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  currentMonth,
  fetchJson,
  fmtScore,
  initials,
  monthLabel,
  monthOptions,
  monthShort,
  normalizeAnalytics,
  postJson,
  type TeamAnalyticsData,
  type TeamPulseInsight,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

const TREND_CONFIG = {
  avgOutputQuality: { label: "Output Quality", color: "var(--chart-1)" },
  avgAttendance: { label: "Attendance", color: "var(--chart-2)" },
  avgTeamwork: { label: "Teamwork", color: "var(--chart-3)" },
  avgOverall: { label: "Overall", color: "var(--foreground)" },
} satisfies ChartConfig;

const DEPT_CONFIG = {
  avgOutputQuality: { label: "Output Quality", color: "var(--chart-1)" },
  avgAttendance: { label: "Attendance", color: "var(--chart-2)" },
  avgTeamwork: { label: "Teamwork", color: "var(--chart-3)" },
} satisfies ChartConfig;

const DIM_KEY_LABEL: Record<TeamPulseInsight["strongestDimension"], string> = {
  outputQuality: "Output Quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
};

function normalizePulse(data: unknown): TeamPulseInsight | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const inner = ((d.insight ?? d.payload ?? d.pulse ?? d) as Record<string, unknown>) ?? {};
  const dim = (v: unknown): TeamPulseInsight["strongestDimension"] =>
    v === "attendance" || v === "teamwork" ? v : "outputQuality";
  const followUpsRaw = Array.isArray(inner.priorityFollowUps) ? inner.priorityFollowUps : [];
  return {
    headline: String(inner.headline ?? ""),
    strongestDimension: dim(inner.strongestDimension),
    watchDimension: dim(inner.watchDimension),
    priorityFollowUps: followUpsRaw.map((f) => {
      const r = (f ?? {}) as Record<string, unknown>;
      return {
        employeeId: String(r.employeeId ?? r.id ?? ""),
        employeeName: String(r.employeeName ?? r.name ?? "Team member"),
        department: String(r.department ?? ""),
        reason: String(r.reason ?? ""),
        suggestedTalkingPoint: String(r.suggestedTalkingPoint ?? r.talkingPoint ?? ""),
      };
    }),
    teamWin: String(inner.teamWin ?? ""),
    recommendedAction: String(inner.recommendedAction ?? ""),
  };
}

function DimensionLegend({ items }: { items: Array<{ label: string; color: string }> }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function CompactDelta({ delta }: { delta: number | null | undefined }) {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) {
    return <span className="font-mono text-xs text-muted-foreground/50">—</span>;
  }
  const rounded = Math.round(delta * 100) / 100;
  if (rounded === 0) {
    return <span className="font-mono text-xs tabular-nums text-muted-foreground">0.00</span>;
  }
  const up = rounded > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-mono text-xs font-medium tabular-nums",
        up ? "text-score-exceptional" : "text-score-critical",
      )}
    >
      <HugeiconsIcon
        icon={up ? ArrowUp01Icon : ArrowDown01Icon}
        strokeWidth={2}
        className="size-3"
      />
      {up ? "+" : ""}
      {rounded.toFixed(2)}
    </span>
  );
}

export function TeamInsightsView({ initialMonth }: { initialMonth: string }) {
  const isMobile = useIsMobile();
  const [month, setMonth] = React.useState(initialMonth || currentMonth());
  const [analytics, setAnalytics] = React.useState<TeamAnalyticsData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [pulse, setPulse] = React.useState<TeamPulseInsight | null>(null);
  const [pulseLoading, setPulseLoading] = React.useState(true);
  const [pulseError, setPulseError] = React.useState<string | null>(null);
  const [pulseRefreshing, setPulseRefreshing] = React.useState(false);

  const loadAnalytics = React.useCallback(async (m: string) => {
    setLoading(true);
    setError(null);
    try {
      const raw = await fetchJson<unknown>(
        `/api/analytics/team?month=${encodeURIComponent(m)}&months=6`,
      );
      setAnalytics(normalizeAnalytics(raw));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load team analytics.");
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPulse = React.useCallback(
    async (m: string, forceRefresh = false) => {
      if (forceRefresh) setPulseRefreshing(true);
      else setPulseLoading(true);
      setPulseError(null);
      try {
        const raw = await postJson<unknown>("/api/ai/team-insights", {
          month: m,
          ...(forceRefresh ? { forceRefresh: true } : {}),
        });
        const parsed = normalizePulse(raw);
        if (!parsed || !parsed.headline) {
          throw new Error("Team Pulse returned no brief for this month yet.");
        }
        setPulse(parsed);
      } catch (e) {
        setPulseError(e instanceof Error ? e.message : "Could not generate the Team Pulse brief.");
      } finally {
        setPulseLoading(false);
        setPulseRefreshing(false);
      }
    },
    [],
  );

  // Initial mount: fetch inside the effect so state only updates after data arrives.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await fetchJson<unknown>(
          `/api/analytics/team?month=${encodeURIComponent(month)}&months=6`,
        );
        if (!cancelled) setAnalytics(normalizeAnalytics(raw));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load team analytics.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    (async () => {
      try {
        const raw = await postJson<unknown>("/api/ai/team-insights", { month });
        const parsed = normalizePulse(raw);
        if (!cancelled) {
          if (!parsed || !parsed.headline) {
            throw new Error("Team Pulse returned no brief for this month yet.");
          }
          setPulse(parsed);
        }
      } catch (e) {
        if (!cancelled) {
          setPulseError(e instanceof Error ? e.message : "Could not generate the Team Pulse brief.");
        }
      } finally {
        if (!cancelled) setPulseLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Initial month only; later changes go through changeMonth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeMonth = (m: string) => {
    setMonth(m);
    const url = new URL(window.location.href);
    url.searchParams.set("month", m);
    window.history.replaceState(null, "", url.toString());
    setPulse(null);
    void loadAnalytics(m);
    void loadPulse(m);
  };

  const trendData = React.useMemo(
    () =>
      (analytics?.monthlyTrend ?? []).map((p) => ({
        month: monthShort(p.reviewMonth).replace(/\s*\d{4}$/, ""),
        fullMonth: monthLabel(p.reviewMonth),
        avgOutputQuality: p.avgOutputQuality,
        avgAttendance: p.avgAttendance,
        avgTeamwork: p.avgTeamwork,
        avgOverall: p.avgOverall,
        reviewCount: p.reviewCount,
      })),
    [analytics],
  );

  const deptData = React.useMemo(
    () =>
      (analytics?.departmentBreakdown ?? []).map((d) => ({
        department: d.department,
        avgOutputQuality: d.avgOutputQuality,
        avgAttendance: d.avgAttendance,
        avgTeamwork: d.avgTeamwork,
        reviewCount: d.reviewCount,
      })),
    [analytics],
  );

  const months = React.useMemo(() => monthOptions(8), []);
  const hasTrend = trendData.some((d) => d.avgOverall !== null && d.avgOverall !== undefined);
  const hasDepts = deptData.length > 0;

  const latestPoint = analytics?.monthlyTrend[analytics.monthlyTrend.length - 1] ?? null;
  const previousPoint =
    analytics && analytics.monthlyTrend.length >= 2
      ? analytics.monthlyTrend[analytics.monthlyTrend.length - 2]
      : null;
  const latestDelta =
    latestPoint?.avgOverall != null && previousPoint?.avgOverall != null
      ? latestPoint.avgOverall - previousPoint.avgOverall
      : null;
  const latestBand = scoreBand(latestPoint?.avgOverall ?? null);
  const attentionCount = analytics?.attentionQueue.length ?? 0;
  const topCount = analytics?.topPerformers.length ?? 0;

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Team Insights
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Six-month performance trends, department benchmarks, and AI Team Pulse for{" "}
            {monthLabel(month)}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <select
              id="insights-month"
              value={month}
              onChange={(e) => changeMonth(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm font-medium outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-label="Insights month"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
            <HugeiconsIcon
              icon={ChevronDownIcon}
              strokeWidth={2}
              className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
          </div>
          <Button
            variant="outline"
            size="lg"
            className="h-9 px-3.5"
            render={<Link href={`/manager?month=${month}`} />}
          >
            Open Review Studio
          </Button>
        </div>
      </div>

      {/* Quiet hairline summary strip */}
      <section
        aria-label="Insights summary"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4"
      >
        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Team average</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading && !analytics ? "—" : fmtScore(latestPoint?.avgOverall ?? null)}
            {latestPoint?.avgOverall != null ? (
              <span className="ml-1 text-sm font-normal text-muted-foreground">/ 5</span>
            ) : null}
          </p>
          <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            {latestBand !== "none" ? (
              <span className="inline-flex items-center gap-1.5">
                <span className={cn("size-1.5 rounded-full", bandDotClass(latestBand))} aria-hidden />
                {BAND_LABELS[latestBand]}
              </span>
            ) : (
              <span>No scores this month</span>
            )}
            {latestDelta !== null ? (
              <>
                <span className="text-border">|</span>
                <CompactDelta delta={latestDelta} />
              </>
            ) : null}
          </p>
        </div>

        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Reviews logged</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading && !analytics ? "—" : (latestPoint?.reviewCount ?? 0)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Across {deptData.length || 5} departments
          </p>
        </div>

        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Top performers</p>
          <p className="mt-1 flex items-center gap-2 font-heading text-xl font-semibold tabular-nums text-foreground">
            <span>{loading && !analytics ? "—" : topCount}</span>
            {!loading && topCount > 0 ? (
              <span className="size-2 rounded-full bg-score-exceptional" aria-hidden />
            ) : null}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Scoring 4.50 or above</p>
        </div>

        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Needs attention</p>
          <p className="mt-1 flex items-center gap-2 font-heading text-xl font-semibold tabular-nums text-foreground">
            <span>{loading && !analytics ? "—" : attentionCount}</span>
            {!loading && attentionCount > 0 ? (
              <span className="size-2 rounded-full bg-score-watch" aria-hidden />
            ) : null}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {loading && !analytics
              ? "Loading…"
              : attentionCount === 0
                ? "All within target"
                : "Below 3.2 or drop 0.5+"}
          </p>
        </div>
      </section>

      {error ? <InlineError message={`Could not load analytics: ${error}`} /> : null}

      {/* Charts row */}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card className="shadow-none">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-heading text-base font-semibold">
              Six-month dimension trend
            </CardTitle>
            <CardDescription>
              Monthly team averages by dimension. Dashed line tracks overall score.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            {loading ? (
              <div className="h-64 animate-pulse rounded-lg bg-muted" aria-label="Loading trend chart" />
            ) : !hasTrend ? (
              <EmptyState
                title="No trend data yet"
                description="Once a few months of check-ins are saved, the dimension trend will appear here."
              />
            ) : (
              <>
                <ChartContainer config={TREND_CONFIG} className="aspect-auto h-64 w-full">
                  <LineChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                    <YAxis domain={[0, 5]} tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey="avgOutputQuality"
                      stroke="var(--color-avgOutputQuality)"
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="avgAttendance"
                      stroke="var(--color-avgAttendance)"
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="avgTeamwork"
                      stroke="var(--color-avgTeamwork)"
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="avgOverall"
                      stroke="var(--color-avgOverall)"
                      strokeWidth={1.5}
                      strokeDasharray="5 4"
                      dot={false}
                      connectNulls
                    />
                  </LineChart>
                </ChartContainer>
                <div className="mt-4 border-t border-border pt-3">
                  <DimensionLegend
                    items={[
                      { label: "Output Quality", color: "var(--chart-1)" },
                      { label: "Attendance", color: "var(--chart-2)" },
                      { label: "Teamwork", color: "var(--chart-3)" },
                      { label: "Overall", color: "var(--foreground)" },
                    ]}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-heading text-base font-semibold">
              Department comparison
            </CardTitle>
            <CardDescription>
              Average dimension scores across reviewed members in {monthLabel(month)}.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            {loading ? (
              <div className="h-64 animate-pulse rounded-lg bg-muted" aria-label="Loading department chart" />
            ) : !hasDepts ? (
              <EmptyState
                title="No department data for this month"
                description="Department averages appear once check-ins for this month are saved."
              />
            ) : (
              <>
                <ChartContainer config={DEPT_CONFIG} className="aspect-auto h-64 w-full">
                  <BarChart
                    data={deptData}
                    layout="vertical"
                    margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
                    barCategoryGap="22%"
                  >
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" domain={[0, 5]} tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis
                      type="category"
                      dataKey="department"
                      tickLine={false}
                      axisLine={false}
                      width={isMobile ? 104 : 136}
                      fontSize={isMobile ? 10.5 : 11.5}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar
                      dataKey="avgOutputQuality"
                      fill="var(--color-avgOutputQuality)"
                      radius={[0, 4, 4, 0]}
                      barSize={9}
                    />
                    <Bar
                      dataKey="avgAttendance"
                      fill="var(--color-avgAttendance)"
                      radius={[0, 4, 4, 0]}
                      barSize={9}
                    />
                    <Bar
                      dataKey="avgTeamwork"
                      fill="var(--color-avgTeamwork)"
                      radius={[0, 4, 4, 0]}
                      barSize={9}
                    />
                  </BarChart>
                </ChartContainer>
                <div className="mt-4 border-t border-border pt-3">
                  <DimensionLegend
                    items={[
                      { label: "Output Quality", color: "var(--chart-1)" },
                      { label: "Attendance", color: "var(--chart-2)" },
                      { label: "Teamwork", color: "var(--chart-3)" },
                    ]}
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Attention queue & Top performers */}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card className="shadow-none">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="font-heading text-base font-semibold">
                  Needs attention
                </CardTitle>
                <CardDescription>
                  Overall below 3.2 or month-over-month drop of 0.5 or more.
                </CardDescription>
              </div>
              {!loading ? (
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {attentionCount} flagged
                </span>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="grid gap-2 p-5" aria-label="Loading attention queue">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : attentionCount === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Nobody flagged this month"
                  description="No score below 3.2 and no sharp month-over-month drops. Keep the rhythm going."
                />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {(analytics?.attentionQueue ?? []).map((item) => (
                  <li
                    key={item.employeeId}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <HugeiconsIcon
                        icon={AlertCircleIcon}
                        strokeWidth={2}
                        className="mt-0.5 size-4 shrink-0 text-score-watch"
                      />
                      <div className="min-w-0 leading-tight">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.employeeName}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {item.department ? `${item.department}` : ""}
                          {item.department && item.reason ? " · " : ""}
                          {item.reason ?? ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <CompactDelta delta={item.delta} />
                      <ScoreBadge score={item.overallScore} />
                      {item.employeeId ? (
                        <Button
                          variant="outline"
                          size="sm"
                          render={<Link href={`/manager?employeeId=${item.employeeId}&month=${month}`} />}
                        >
                          Review
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="font-heading text-base font-semibold">
                  Top performers
                </CardTitle>
                <CardDescription>
                  Team members scoring 4.50 or above in {monthLabel(month)}.
                </CardDescription>
              </div>
              {!loading ? (
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {topCount} total
                </span>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="grid gap-2 p-5" aria-label="Loading top performers">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : topCount === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No top performers yet this month"
                  description="Anyone scoring 4.5 or above this month will be highlighted here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {(analytics?.topPerformers ?? []).map((item) => (
                  <li
                    key={item.employeeId}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar size="sm" className="bg-primary/10">
                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                          {initials(item.employeeName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 leading-tight">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.employeeName}
                        </p>
                        {item.department ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {item.department}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <ScoreBadge score={item.overallScore} showBandLabel />
                      {item.employeeId ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-foreground"
                          render={<Link href={`/manager?employeeId=${item.employeeId}&month=${month}`} />}
                        >
                          View
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Team Pulse Brief */}
      <Card className="overflow-hidden border-primary/25 shadow-none pt-0">
        <CardHeader className="border-b border-border bg-primary/[0.03] py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
                <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-4.5 text-primary" />
                AI Team Pulse
              </CardTitle>
              <CardDescription className="mt-0.5">
                Synthesis of {monthLabel(month)} check-ins, score shifts, and recommended follow-ups.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadPulse(month, true)}
              disabled={pulseLoading || pulseRefreshing}
            >
              {pulseRefreshing ? (
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
              ) : (
                <HugeiconsIcon icon={RefreshIcon} strokeWidth={2} />
              )}
              {pulseRefreshing ? "Refreshing AI Pulse…" : "Refresh AI Pulse"}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {pulseLoading ? (
            <div className="grid gap-4" aria-label="Generating AI Team Pulse">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin text-primary" />
                Synthesizing {monthLabel(month)} check-ins with AI…
              </p>
              <div className="h-20 animate-pulse rounded-xl bg-muted" />
              <div className="grid gap-3 md:grid-cols-2">
                <div className="h-24 animate-pulse rounded-xl bg-muted" />
                <div className="h-24 animate-pulse rounded-xl bg-muted" />
              </div>
            </div>
          ) : pulseError && !pulse ? (
            <div className="grid gap-3">
              <InlineError message={pulseError} />
              <div>
                <Button variant="outline" size="sm" onClick={() => void loadPulse(month, true)}>
                  Retry AI Pulse
                </Button>
              </div>
            </div>
          ) : pulse ? (
            <div className="grid gap-5">
              {pulseError ? (
                <InlineError message={`Showing the last brief — refresh failed: ${pulseError}`} />
              ) : null}

              <p className="max-w-[70ch] font-heading text-lg leading-snug font-medium text-foreground">
                {pulse.headline}
              </p>

              <div className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-muted/20 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="px-4 py-3">
                  <p className="text-xs text-muted-foreground">Strongest dimension</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <span className="size-2 rounded-full bg-score-exceptional" aria-hidden />
                    {DIM_KEY_LABEL[pulse.strongestDimension]}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-xs text-muted-foreground">Watch dimension</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <span className="size-2 rounded-full bg-score-watch" aria-hidden />
                    {DIM_KEY_LABEL[pulse.watchDimension]}
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-xs text-muted-foreground">Team win</p>
                  <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                    {pulse.teamWin || "Steady operational execution across shifts."}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground">Priority 1:1 follow-ups</h3>
                {pulse.priorityFollowUps.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No urgent follow-ups flagged by the brief this month.
                  </p>
                ) : (
                  <ul className="mt-3 grid gap-3 md:grid-cols-2">
                    {pulse.priorityFollowUps.map((f) => (
                      <li
                        key={`${f.employeeId}-${f.employeeName}`}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                      >
                        <div>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground">
                                {f.employeeName}
                              </p>
                              {f.department ? (
                                <p className="text-xs text-muted-foreground">{f.department}</p>
                              ) : null}
                            </div>
                            {f.employeeId ? (
                              <Button
                                variant="outline"
                                size="sm"
                                render={
                                  <Link href={`/manager?employeeId=${f.employeeId}&month=${month}`} />
                                }
                              >
                                Open review
                              </Button>
                            ) : null}
                          </div>
                          <p className="mt-2.5 text-sm leading-relaxed text-foreground/85">
                            {f.reason}
                          </p>
                        </div>
                        {f.suggestedTalkingPoint ? (
                          <p className="border-t border-border pt-2.5 text-xs leading-relaxed text-muted-foreground">
                            <span className="font-medium text-foreground">Talking point:</span>{" "}
                            {f.suggestedTalkingPoint}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {pulse.recommendedAction ? (
                <div className="rounded-r-xl border-l-2 border-primary bg-muted/35 px-4 py-3.5">
                  <p className="text-xs font-medium text-primary">Recommended manager action</p>
                  <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-foreground/90">
                    {pulse.recommendedAction}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
