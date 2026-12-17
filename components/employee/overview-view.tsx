"use client";

import * as React from "react";
import Link from "next/link";
import { Line, LineChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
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
import { ScoreBadge } from "@/components/shared/score-badge";
import { ScoreDimensionBars } from "@/components/shared/score-dimension-bars";
import { DeltaPill } from "@/components/shared/delta-pill";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import {
  fetchJson,
  fmtScore,
  monthLabel,
  monthShort,
  normalizeEmployeeDetail,
  formatTimestamp,
  type EmployeeDetailData,
} from "@/components/shared/api-client";

const TRAJECTORY_CONFIG = {
  overall: { label: "Overall", color: "var(--primary)" },
  outputQuality: { label: "Output Quality", color: "var(--chart-1)" },
  attendance: { label: "Attendance", color: "var(--chart-2)" },
  teamwork: { label: "Teamwork", color: "var(--chart-3)" },
} satisfies ChartConfig;

export function OverviewView({
  userId,
  userName,
  department,
}: {
  userId: string;
  userName: string;
  department: string;
}) {
  const [detail, setDetail] = React.useState<EmployeeDetailData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await fetchJson<unknown>(`/api/employees/${userId}`);
        if (!cancelled) setDetail(normalizeEmployeeDetail(raw));
      } catch (e) {
        if (!cancelled)
          setError(
            e instanceof Error ? e.message : "Could not load your check-ins.",
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const reviews = React.useMemo(
    () =>
      [...(detail?.reviews ?? [])].sort((a, b) =>
        b.reviewMonth.localeCompare(a.reviewMonth),
      ),
    [detail],
  );
  const latest = reviews[0] ?? null;
  const previous = reviews[1] ?? null;
  const delta =
    latest && previous ? latest.overallScore - previous.overallScore : null;

  const trajectory = React.useMemo(
    () =>
      [...reviews].reverse().map((r) => ({
        month: monthShort(r.reviewMonth).replace(/\s*\d{4}$/, ""),
        overall: r.overallScore,
        outputQuality: r.outputQuality,
        attendance: r.attendance,
        teamwork: r.teamwork,
      })),
    [reviews],
  );

  const displayName = detail?.employee.name ?? userName;
  const displayDept = detail?.employee.department ?? department;

  if (loading) {
    return (
      <div
        className="grid gap-6"
        aria-label="Loading your performance overview"
      >
        <div className="grid gap-2">
          <div className="h-7 w-56 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-44 animate-pulse rounded-xl bg-muted" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="grid gap-6">
        <PageHeading name={displayName} department={displayDept} />
        <InlineError message={`Could not load your check-ins: ${error}`} />
      </div>
    );
  }

  if (!latest) {
    return (
      <div className="grid gap-6">
        <PageHeading name={displayName} department={displayDept} />
        <EmptyState
          title="Your first check-in has not landed yet"
          description="Monthly reviews appear here after Priya saves your first scorecard. Your timeline will build month by month from there."
          action={
            <Button
              variant="outline"
              size="sm"
              render={<Link href="/employee/growth" />}
            >
              See what your Growth Brief will include
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeading name={displayName} department={displayDept} />

      {/* Latest check-in */}
      <Card>
        <CardContent className="grid gap-5 py-5 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="text-sm text-muted-foreground">
              Latest check-in · {monthLabel(latest.reviewMonth)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <ScoreBadge
                score={latest.overallScore}
                showBandLabel
                className="px-3 py-1"
              />
              <DeltaPill delta={delta} suffix="vs prev month" />
            </div>
            <p className="mt-3 font-mono text-4xl leading-none font-semibold tracking-tight tabular-nums">
              {fmtScore(latest.overallScore)}
              <span className="text-lg font-normal text-muted-foreground">
                {" "}
                / 5.00
              </span>
            </p>
            <p className="mt-2.5 text-xs text-muted-foreground">
              {latest.managerName
                ? `Reviewed by ${latest.managerName}`
                : "Reviewed by Priya Sharma"}
              {latest.createdAt
                ? ` · ${formatTimestamp(latest.createdAt)}`
                : ""}
            </p>
            <div className="mt-4 border-t border-border pt-3.5">
              <ScoreDimensionBars
                scores={{
                  outputQuality: latest.outputQuality,
                  attendance: latest.attendance,
                  teamwork: latest.teamwork,
                }}
              />
            </div>
          </div>
          <div className="min-w-0 lg:border-l lg:border-border lg:pl-5">
            <p className="text-sm font-medium text-foreground">
              Manager feedback
            </p>
            <blockquote className="mt-2 max-w-[68ch] text-[0.95rem] leading-relaxed text-foreground/90">
              {latest.comment}
            </blockquote>
            {latest.aiAssisted ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Drafted with Gemini, edited and approved by your manager.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Score trajectory</CardTitle>
            <CardDescription>
              Overall score by month, with dimension lines.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {trajectory.length < 2 ? (
              <EmptyState
                title="Trajectory needs one more month"
                description="After your next check-in, this chart will show how your scores are moving."
              />
            ) : (
              <>
                <ChartContainer
                  config={TRAJECTORY_CONFIG}
                  className="aspect-auto h-64 w-full"
                >
                  <LineChart
                    data={trajectory}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      fontSize={12}
                    />
                    <YAxis
                      domain={[0, 5]}
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      fontSize={12}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey="outputQuality"
                      stroke="var(--color-outputQuality)"
                      strokeWidth={1.5}
                      dot={false}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="attendance"
                      stroke="var(--color-attendance)"
                      strokeWidth={1.5}
                      dot={false}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="teamwork"
                      stroke="var(--color-teamwork)"
                      strokeWidth={1.5}
                      dot={false}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="overall"
                      stroke="var(--color-overall)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      connectNulls
                    />
                  </LineChart>
                </ChartContainer>
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                  {[
                    ["Overall", "var(--primary)"],
                    ["Output Quality", "var(--chart-1)"],
                    ["Attendance", "var(--chart-2)"],
                    ["Teamwork", "var(--chart-3)"],
                  ].map(([label, color]) => (
                    <li
                      key={label}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground"
                    >
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden
                      />
                      {label}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>Dimension averages</CardTitle>
            <CardDescription>
              Across {reviews.length} recorded check-in
              {reviews.length === 1 ? "" : "s"}.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col justify-between gap-4 h-full">
            <ScoreDimensionBars
              scores={{
                outputQuality: detail?.averages.outputQualityAvg ?? null,
                attendance: detail?.averages.attendanceAvg ?? null,
                teamwork: detail?.averages.teamworkAvg ?? null,
              }}
            />
            <div>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
                <span className="text-sm text-muted-foreground">
                  Overall average
                </span>
                <span className="font-mono text-lg font-semibold tabular-nums">
                  {fmtScore(detail?.averages.overallAvg ?? null)}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    / 5.00
                  </span>
                </span>
              </div>
              <Button
                variant="outline"
                className="mt-4 w-full"
                render={<Link href="/employee/growth" />}
              >
                Read my Growth Brief
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  strokeWidth={2}
                  data-icon="inline-end"
                />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent preview */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Recent check-ins</CardTitle>
              <CardDescription>
                Your last three months at a glance.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              render={<Link href="/employee/timeline" />}
            >
              View full timeline
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                strokeWidth={2}
                data-icon="inline-end"
              />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {reviews.slice(0, 3).map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-sm font-medium">
                    {monthLabel(r.reviewMonth)}
                  </span>
                  <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                    {r.comment}
                  </span>
                </span>
                <ScoreBadge score={r.overallScore} />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function PageHeading({
  name,
  department,
}: {
  name: string;
  department: string;
}) {
  return (
    <div>
      <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
        My Performance
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {name} · {department}
      </p>
    </div>
  );
}
