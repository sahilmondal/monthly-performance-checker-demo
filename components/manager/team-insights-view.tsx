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
  ChevronDownIcon,
  Loading03Icon,
  RefreshIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { ScoreBadge } from "@/components/shared/score-badge";
import { DeltaPill } from "@/components/shared/delta-pill";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import {
  currentMonth,
  fetchJson,
  monthLabel,
  monthOptions,
  normalizeAnalytics,
  monthShort,
  postJson,
  type TeamAnalyticsData,
  type TeamPulseInsight,
} from "@/components/shared/api-client";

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

export function TeamInsightsView({ initialMonth }: { initialMonth: string }) {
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
        if (!parsed || !parsed.headline) throw new Error("Team Pulse returned no brief for this month yet.");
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
          if (!parsed || !parsed.headline) throw new Error("Team Pulse returned no brief for this month yet.");
          setPulse(parsed);
        }
      } catch (e) {
        if (!cancelled) setPulseError(e instanceof Error ? e.message : "Could not generate the Team Pulse brief.");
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

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Team Insights
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Six-month dimension trends, department comparison, and the Gemini Team Pulse for{" "}
            {monthLabel(month)}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="insights-month" className="text-sm text-muted-foreground">
            Month
          </label>
          <div className="relative">
            <select
              id="insights-month"
              value={month}
              onChange={(e) => changeMonth(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm font-medium shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
        </div>
      </div>

      {error ? <InlineError message={`Could not load analytics: ${error}`} /> : null}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Dimension trend — last 6 months</CardTitle>
            <CardDescription>Team averages per month. Overall is the dashed line.</CardDescription>
          </CardHeader>
          <CardContent>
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
                    <Line type="monotone" dataKey="avgOutputQuality" stroke="var(--color-avgOutputQuality)" strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey="avgAttendance" stroke="var(--color-avgAttendance)" strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey="avgTeamwork" stroke="var(--color-avgTeamwork)" strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey="avgOverall" stroke="var(--color-avgOverall)" strokeWidth={1.5} strokeDasharray="5 4" dot={false} connectNulls />
                  </LineChart>
                </ChartContainer>
                <div className="mt-3">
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

        <Card>
          <CardHeader>
            <CardTitle>Departments — {monthLabel(month)}</CardTitle>
            <CardDescription>Average dimension scores for reviewed team members.</CardDescription>
          </CardHeader>
          <CardContent>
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
                  <BarChart data={deptData} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }} barCategoryGap="22%">
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" domain={[0, 5]} tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis type="category" dataKey="department" tickLine={false} axisLine={false} width={132} fontSize={11.5} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="avgOutputQuality" fill="var(--color-avgOutputQuality)" radius={[0, 4, 4, 0]} barSize={10} />
                    <Bar dataKey="avgAttendance" fill="var(--color-avgAttendance)" radius={[0, 4, 4, 0]} barSize={10} />
                    <Bar dataKey="avgTeamwork" fill="var(--color-avgTeamwork)" radius={[0, 4, 4, 0]} barSize={10} />
                  </BarChart>
                </ChartContainer>
                <div className="mt-3">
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

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Needs attention</CardTitle>
            <CardDescription>
              Overall below 3.2 or down 0.5+ versus last month in {monthLabel(month)}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid gap-2" aria-label="Loading attention queue">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : (analytics?.attentionQueue ?? []).length === 0 ? (
              <EmptyState
                title="Nobody flagged this month"
                description="No score below 3.2 and no sharp month-over-month drops. Keep the rhythm going."
              />
            ) : (
              <ul className="grid gap-2">
                {(analytics?.attentionQueue ?? []).map((item) => (
                  <li
                    key={item.employeeId}
                    className="flex flex-wrap items-center gap-2.5 rounded-lg border border-border px-3.5 py-3"
                  >
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <HugeiconsIcon icon={AlertCircleIcon} strokeWidth={2} className="size-4 shrink-0 text-score-watch" />
                        <span className="truncate">{item.employeeName}</span>
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {item.department ?? ""} {item.reason ? `· ${item.reason}` : ""}
                      </span>
                    </span>
                    <ScoreBadge score={item.overallScore} />
                    <DeltaPill delta={item.delta} suffix={null} />
                    {item.employeeId ? (
                      <Button
                        variant="outline"
                        size="sm"
                        render={<Link href={`/manager?employeeId=${item.employeeId}&month=${month}`} />}
                      >
                        Open review
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top performers</CardTitle>
            <CardDescription>Overall 4.5 or above in {monthLabel(month)}.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="grid gap-2" aria-label="Loading top performers">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-11 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : (analytics?.topPerformers ?? []).length === 0 ? (
              <EmptyState
                title="No top performers yet this month"
                description="Anyone scoring 4.5 or above this month will be highlighted here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {(analytics?.topPerformers ?? []).map((item) => (
                  <li key={item.employeeId} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-sm font-medium">{item.employeeName}</span>
                      {item.department ? (
                        <span className="block text-xs text-muted-foreground">{item.department}</span>
                      ) : null}
                    </span>
                    <ScoreBadge score={item.overallScore} showBandLabel />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Gemini Team Pulse */}
      <Card className="border-primary/20">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-5 text-primary" />
                Team Pulse Brief
              </CardTitle>
              <CardDescription>
                Gemini synthesis of {monthLabel(month)} check-ins and month-over-month movement.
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
              Refresh Team Pulse
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {pulseLoading ? (
            <div className="grid gap-3" aria-label="Generating Team Pulse">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
                Synthesizing {monthLabel(month)} check-ins…
              </p>
              <div className="h-16 animate-pulse rounded-lg bg-muted" />
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="h-24 animate-pulse rounded-lg bg-muted" />
                <div className="h-24 animate-pulse rounded-lg bg-muted" />
              </div>
            </div>
          ) : pulseError && !pulse ? (
            <div className="grid gap-3">
              <InlineError message={pulseError} />
              <div>
                <Button variant="outline" size="sm" onClick={() => void loadPulse(month, true)}>
                  Try again
                </Button>
              </div>
            </div>
          ) : pulse ? (
            <div className="grid gap-5">
              {pulseError ? <InlineError message={`Showing the last brief — refresh failed: ${pulseError}`} /> : null}
              <p className="max-w-[68ch] font-heading text-lg leading-snug font-medium text-foreground">
                {pulse.headline}
              </p>

              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="h-6 px-2.5">
                  Strongest: {DIM_KEY_LABEL[pulse.strongestDimension]}
                </Badge>
                <Badge variant="outline" className="h-6 px-2.5 text-score-watch">
                  Watch: {DIM_KEY_LABEL[pulse.watchDimension]}
                </Badge>
                {pulse.teamWin ? (
                  <span className="inline-flex items-center rounded-md bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                    Team win — {pulse.teamWin}
                  </span>
                ) : null}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground">Priority 1:1 follow-ups</h3>
                {pulse.priorityFollowUps.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No urgent follow-ups flagged by the brief this month.
                  </p>
                ) : (
                  <ul className="mt-3 grid gap-2.5">
                    {pulse.priorityFollowUps.map((f) => (
                      <li
                        key={`${f.employeeId}-${f.employeeName}`}
                        className="rounded-lg border border-border px-4 py-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="text-sm font-medium">
                            {f.employeeName}
                            {f.department ? (
                              <span className="font-normal text-muted-foreground"> · {f.department}</span>
                            ) : null}
                          </p>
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
                        <p className="mt-1.5 text-sm leading-relaxed text-foreground/85">{f.reason}</p>
                        {f.suggestedTalkingPoint ? (
                          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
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
                <div className="rounded-lg bg-muted/60 px-4 py-3.5">
                  <p className="text-sm font-medium text-foreground">Recommended manager action</p>
                  <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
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
