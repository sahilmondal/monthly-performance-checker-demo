"use client";

import * as React from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { ScoreBadge, bandDotClass, scoreBand } from "@/components/shared/score-badge";
import { DimensionMeter } from "@/components/shared/score-dimension-bars";
import { DeltaPill } from "@/components/shared/delta-pill";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import { CRYSTAL_EASE, CRYSTAL_SPRING } from "@/components/motion/primitives";
import {
  fetchJson,
  formatTimestamp,
  monthLabel,
  normalizeEmployeeDetail,
  type EmployeeDetailData,
  type ReviewDTO,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

type DimFilter = "all" | "outputQuality" | "attendance" | "teamwork";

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

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await fetchJson<unknown>(`/api/employees/${userId}`);
        if (!cancelled) setDetail(normalizeEmployeeDetail(raw));
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Could not load your timeline.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const reviewsDesc: ReviewDTO[] = React.useMemo(
    () =>
      [...(detail?.reviews ?? [])].sort((a, b) => b.reviewMonth.localeCompare(a.reviewMonth)),
    [detail],
  );

  const deltaFor = (index: number): number | null => {
    const current = reviewsDesc[index];
    const older = reviewsDesc[index + 1];
    if (!current || !older) return null;
    return current.overallScore - older.overallScore;
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Feedback Timeline
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {detail?.employee.name ?? userName} · {detail?.employee.department ?? department} — every
            monthly check-in, newest first.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Highlight a dimension">
          {DIM_FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={active}
                className={cn(
                  "relative z-10 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-transparent text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="timeline-dim-pill"
                    transition={CRYSTAL_SPRING}
                    aria-hidden
                    className="absolute inset-0 -z-10 rounded-full bg-primary"
                  />
                ) : null}
                {f.chartVar ? (
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: active ? "currentColor" : f.chartVar }}
                    aria-hidden
                  />
                ) : null}
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {filter !== "all" ? (
        <p className="text-sm text-muted-foreground">
          Highlighting <span className="font-medium text-foreground">{DIM_META[filter].label}</span> in
          each month below. All scores and feedback stay visible.
        </p>
      ) : null}

      {loading ? (
        <div className="grid gap-4 pl-6" aria-label="Loading timeline">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : error ? (
        <InlineError message={`Could not load your timeline: ${error}`} />
      ) : reviewsDesc.length === 0 ? (
        <EmptyState
          title="No check-ins on your timeline yet"
          description="After Priya saves your first monthly review, it will appear here with scores, dimension meters, and the full feedback note. Check-ins run every month."
        />
      ) : (
        <ol className="relative ml-2 grid gap-5 border-l-2 border-border pl-6 sm:ml-3 sm:pl-8">
          {reviewsDesc.map((review, i) => {
            const band = scoreBand(review.overallScore);
            return (
              <motion.li
                key={review.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: Math.min(i * 0.05, 0.25), ease: CRYSTAL_EASE }}
                className="relative"
              >
                <span
                  className={cn(
                    "absolute top-5 -left-[calc(1.5rem+7px)] size-3.5 rounded-full ring-4 ring-background sm:-left-[calc(2rem+7px)]",
                    bandDotClass(band),
                  )}
                  aria-hidden
                />
                <article className="rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:border-primary/30 sm:px-5 sm:py-5">
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="leading-tight">
                      <h2 className="font-heading text-base font-semibold">
                        {monthLabel(review.reviewMonth)}
                      </h2>
                      <p className="mt-1 font-mono text-[0.72rem] tabular-nums text-muted-foreground">
                        {review.createdAt ? `${formatTimestamp(review.createdAt)} IST` : review.reviewMonth}
                        {review.managerName ? ` · by ${review.managerName}` : " · by Priya Sharma"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <ScoreBadge score={review.overallScore} showBandLabel />
                      <DeltaPill delta={deltaFor(i)} suffix={null} />
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {(Object.keys(DIM_META) as Array<keyof typeof DIM_META>).map((key) => {
                      const emphasized = filter === key;
                      const dimmed = filter !== "all" && !emphasized;
                      return (
                        <div key={key} className={cn("transition-opacity", dimmed && "opacity-45")}>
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
                    <p className="max-w-[68ch] border-l-2 border-primary/35 pl-3.5 text-[0.95rem] leading-relaxed text-foreground/90">
                      {review.comment}
                    </p>
                  </div>

                  {review.aiAssisted ? (
                    <div className="mt-3">
                      <Badge variant="outline" className="text-[0.68rem]">
                        <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3 text-primary" />
                        AI-assisted draft · reviewed by manager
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
