"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BAND_LABELS, ScoreBadge, bandDotClass, scoreBand } from "@/components/shared/score-badge";
import { DimensionMeter } from "@/components/shared/score-dimension-bars";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import { CRYSTAL_EASE } from "@/components/motion/primitives";
import {
  fetchJson,
  fmtScore,
  formatTimestamp,
  monthLabel,
  normalizeEmployeeDetail,
  type EmployeeDetailData,
  type ReviewDTO,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

type DimFilter = "all" | "outputQuality" | "attendance" | "teamwork";
type SortOrder = "newest" | "oldest";

const DIM_FILTERS: Array<{ key: DimFilter; label: string; chartVar?: string }> = [
  { key: "all", label: "All dimensions" },
  { key: "outputQuality", label: "Output Quality", chartVar: "var(--chart-1)" },
  { key: "attendance", label: "Attendance", chartVar: "var(--chart-2)" },
  { key: "teamwork", label: "Teamwork", chartVar: "var(--chart-3)" },
];

const DIM_META: Record<Exclude<DimFilter, "all">, { label: string; chartVar: string }> = {
  outputQuality: { label: "Output Quality", chartVar: "var(--chart-1)" },
  attendance: { label: "Attendance", chartVar: "var(--chart-2)" },
  teamwork: { label: "Teamwork", chartVar: "var(--chart-3)" },
};

function CompactDelta({
  delta,
  suffix,
}: {
  delta: number | null | undefined;
  suffix?: string;
}) {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) {
    return null;
  }
  const rounded = Math.round(delta * 100) / 100;
  if (rounded === 0) {
    return (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        0.00{suffix ? ` ${suffix}` : ""}
      </span>
    );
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
      <span>
        {up ? "+" : ""}
        {rounded.toFixed(2)}
      </span>
      {suffix ? (
        <span className="ml-0.5 font-sans font-normal text-muted-foreground">{suffix}</span>
      ) : null}
    </span>
  );
}

function strongestArea(averages?: EmployeeDetailData["averages"] | null) {
  if (!averages) return null;
  const entries: Array<{ label: string; value: number | null; chartVar: string }> = [
    { label: "Output Quality", value: averages.outputQualityAvg, chartVar: "var(--chart-1)" },
    { label: "Attendance", value: averages.attendanceAvg, chartVar: "var(--chart-2)" },
    { label: "Teamwork", value: averages.teamworkAvg, chartVar: "var(--chart-3)" },
  ];
  const valid = entries.filter((e): e is { label: string; value: number; chartVar: string } => e.value != null);
  if (valid.length === 0) return null;
  valid.sort((a, b) => b.value - a.value);
  return valid[0];
}

export function FeedbackTimeline({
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
  const [filter, setFilter] = React.useState<DimFilter>("all");
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("newest");

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await fetchJson<unknown>(`/api/employees/${userId}`);
        if (!cancelled) setDetail(normalizeEmployeeDetail(raw));
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not load your timeline.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const reviewsDesc: ReviewDTO[] = React.useMemo(
    () => [...(detail?.reviews ?? [])].sort((a, b) => b.reviewMonth.localeCompare(a.reviewMonth)),
    [detail],
  );

  // Always compute month-over-month delta chronologically regardless of display sort order.
  const deltaById = React.useMemo(() => {
    const map = new Map<string, number | null>();
    for (let i = 0; i < reviewsDesc.length; i++) {
      const cur = reviewsDesc[i];
      const older = reviewsDesc[i + 1];
      map.set(cur.id, older ? cur.overallScore - older.overallScore : null);
    }
    return map;
  }, [reviewsDesc]);

  const visibleReviews = React.useMemo(
    () => (sortOrder === "newest" ? reviewsDesc : [...reviewsDesc].reverse()),
    [reviewsDesc, sortOrder],
  );

  const latest = reviewsDesc[0] ?? null;
  const latestDelta = latest ? (deltaById.get(latest.id) ?? null) : null;
  const latestBand = scoreBand(latest?.overallScore ?? null);
  const overallAvg = detail?.averages.overallAvg ?? null;
  const overallBand = scoreBand(overallAvg);
  const topDim = strongestArea(detail?.averages);

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Feedback Timeline
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monthly scores and manager notes for {detail?.employee.name ?? userName} (
            {detail?.employee.department ?? department}).
          </p>
        </div>

        <Button variant="outline" size="lg" className="h-9 px-3.5" render={<Link href="/employee/growth" />}>
          View Growth Brief
        </Button>
      </div>

      {/* Quiet hairline summary strip */}
      <section
        aria-label="Timeline summary"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4"
      >
        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Recorded check-ins</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : reviewsDesc.length}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {loading
              ? "Loading…"
              : latest
                ? `Latest: ${monthLabel(latest.reviewMonth)}`
                : "No reviews yet"}
          </p>
        </div>

        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Latest score</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : fmtScore(latest?.overallScore ?? null)}
            {latest ? (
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
              <span>Pending first check-in</span>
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
          <p className="text-xs text-muted-foreground">All-time average</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : fmtScore(overallAvg)}
            {overallAvg !== null ? (
              <span className="ml-1 text-sm font-normal text-muted-foreground">/ 5</span>
            ) : null}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            {overallBand !== "none" ? (
              <>
                <span className={cn("size-1.5 rounded-full", bandDotClass(overallBand))} aria-hidden />
                <span>{BAND_LABELS[overallBand]}</span>
              </>
            ) : (
              <span>No average yet</span>
            )}
          </p>
        </div>

        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Strongest dimension</p>
          <p className="mt-1 truncate font-heading text-lg font-semibold text-foreground">
            {loading ? "—" : (topDim?.label ?? "—")}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            {topDim ? (
              <>
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: topDim.chartVar }}
                  aria-hidden
                />
                <span className="font-mono tabular-nums">{fmtScore(topDim.value)} / 5 avg</span>
              </>
            ) : (
              <span>Tracked across check-ins</span>
            )}
          </p>
        </div>
      </section>

      {/* Filter & sort toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="grid w-full grid-cols-2 items-center rounded-lg border border-border bg-muted/45 p-0.5 sm:inline-flex sm:w-auto"
          role="group"
          aria-label="Highlight a dimension"
        >
          {DIM_FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors sm:h-7.5",
                  active
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {f.chartVar ? (
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: f.chartVar }}
                    aria-hidden
                  />
                ) : null}
                <span className="truncate">{f.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
          {filter !== "all" ? (
            <span className="text-xs text-muted-foreground">
              Focusing on <span className="font-medium text-foreground">{DIM_META[filter].label}</span>
            </span>
          ) : null}
          <div
            className="grid w-full grid-cols-2 items-center rounded-lg border border-border bg-muted/45 p-0.5 sm:inline-flex sm:w-auto"
            role="group"
            aria-label="Sort timeline"
          >
            {(
              [
                ["newest", "Newest first"],
                ["oldest", "Oldest first"],
              ] as Array<[SortOrder, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSortOrder(key)}
                aria-pressed={sortOrder === key}
                className={cn(
                  "h-7.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                  sortOrder === key
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Timeline feed */}
      {loading ? (
        <div className="grid gap-4" aria-label="Loading timeline">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : error ? (
        <InlineError message={`Could not load your timeline: ${error}`} />
      ) : visibleReviews.length === 0 ? (
        <EmptyState
          title="No check-ins on your timeline yet"
          description="After your manager saves your first monthly review, it will appear here with scores, dimension meters, and feedback."
        />
      ) : (
        <ol className="grid gap-4">
          {visibleReviews.map((review, i) => {
            const band = scoreBand(review.overallScore);
            const delta = deltaById.get(review.id) ?? null;
            const isLast = i === visibleReviews.length - 1;
            const isLatest = latest?.id === review.id;

            return (
              <motion.li
                key={review.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay: Math.min(i * 0.04, 0.2),
                  ease: CRYSTAL_EASE,
                }}
                className="grid grid-cols-[14px_1fr] gap-2.5 sm:grid-cols-[20px_1fr] sm:gap-4"
              >
                {/* Vertical timeline rail */}
                <div className="relative flex justify-center">
                  {!isLast ? (
                    <span
                      aria-hidden
                      className="absolute top-6 bottom-[-1rem] w-px bg-border"
                    />
                  ) : null}
                  <span
                    aria-hidden
                    className={cn(
                      "relative mt-5 size-3 rounded-full ring-4 ring-background",
                      bandDotClass(band),
                    )}
                  />
                </div>

                {/* Review card */}
                <article
                  className={cn(
                    "rounded-xl border bg-card px-4 py-4 transition-colors sm:px-5 sm:py-5",
                    isLatest ? "border-primary/25" : "border-border hover:border-border/80",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="leading-tight">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-base font-semibold text-foreground">
                          {monthLabel(review.reviewMonth)}
                        </h2>
                        {isLatest ? (
                          <span className="rounded-full border border-primary/25 bg-primary/8 px-2 py-0.5 text-[0.68rem] font-medium text-primary">
                            Latest
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 font-mono text-[0.72rem] tabular-nums text-muted-foreground">
                        {review.createdAt ? `${formatTimestamp(review.createdAt)} IST` : review.reviewMonth}
                        {" · "}
                        {review.managerName ? `Reviewed by ${review.managerName}` : "Manager check-in"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <CompactDelta delta={delta} suffix="vs prior" />
                      <ScoreBadge score={review.overallScore} showBandLabel />
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {(Object.keys(DIM_META) as Array<keyof typeof DIM_META>).map((key) => {
                      const emphasized = filter === key;
                      const dimmed = filter !== "all" && !emphasized;
                      return (
                        <div
                          key={key}
                          className={cn(
                            "rounded-lg transition-all",
                            emphasized && "bg-primary/[0.04] p-2.5 ring-1 ring-primary/25 sm:-m-1",
                            dimmed && "opacity-40",
                          )}
                        >
                          <DimensionMeter
                            label={DIM_META[key].label}
                            value={review[key]}
                            colorVar={DIM_META[key].chartVar}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 border-t border-border pt-3.5">
                    <p className="max-w-[70ch] border-l-2 border-primary/35 pl-3.5 text-[0.94rem] leading-relaxed text-foreground/90">
                      {review.comment}
                    </p>
                  </div>

                  {review.aiAssisted ? (
                    <div className="mt-3">
                      <Badge variant="outline" className="text-[0.68rem] text-muted-foreground">
                        <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3 text-primary" />
                        AI-assisted draft reviewed by manager
                      </Badge>
                    </div>
                  ) : null}
                </article>
              </motion.li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
