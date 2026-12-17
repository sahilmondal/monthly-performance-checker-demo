"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  CheckmarkCircle02Icon,
} from "@hugeicons/core-free-icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScoreBadge } from "@/components/shared/score-badge";
import { CRYSTAL_EASE, CRYSTAL_SPRING } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

const DIMENSIONS = [
  { key: "outputQuality", label: "Output Quality", chartVar: "var(--chart-1)" },
  { key: "attendance", label: "Attendance", chartVar: "var(--chart-2)" },
  { key: "teamwork", label: "Teamwork", chartVar: "var(--chart-3)" },
] as const;

type DimKey = (typeof DIMENSIONS)[number]["key"];

const EMPLOYEE_MONTHS = [
  { month: "Sep", overall: 4.0 },
  { month: "Oct", overall: 4.33 },
  { month: "Nov", overall: 4.33 },
  { month: "Dec", overall: 4.67 },
];

function Sparkline() {
  const w = 280;
  const h = 76;
  const min = 3.4;
  const max = 5;
  const pts = EMPLOYEE_MONTHS.map((d, i) => {
    const x = 14 + (i * (w - 28)) / (EMPLOYEE_MONTHS.length - 1);
    const y = h - 12 - ((d.overall - min) / (max - min)) * (h - 24);
    return [x, y] as const;
  });
  const path = pts
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${path} L${pts[pts.length - 1][0].toFixed(1)},${h - 6} L${pts[0][0].toFixed(1)},${h - 6} Z`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Score trajectory rising from 4.0 to 4.67"
      >
        <defs>
          <linearGradient id="crystal-spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={areaPath}
          fill="url(#crystal-spark-fill)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.12 }}
        />
        <motion.path
          d={path}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.65, ease: CRYSTAL_EASE }}
        />
        {pts.map(([x, y], i) => (
          <motion.circle
            key={EMPLOYEE_MONTHS[i].month}
            cx={x}
            cy={y}
            r="3.75"
            fill="var(--card)"
            stroke="var(--primary)"
            strokeWidth="2"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.18 + i * 0.08, ...CRYSTAL_SPRING }}
          />
        ))}
      </svg>
      <div className="mt-2 flex justify-between px-1.5">
        {EMPLOYEE_MONTHS.map((d) => (
          <span key={d.month} className="flex flex-col items-center gap-0.5">
            <span className="font-mono text-[0.72rem] font-medium tabular-nums text-foreground">
              {d.overall.toFixed(2)}
            </span>
            <span className="text-[0.68rem] text-muted-foreground">{d.month}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function HeroInteractivePreview() {
  const [view, setView] = React.useState<"manager" | "employee">("manager");
  const [scores, setScores] = React.useState<Record<DimKey, number>>({
    outputQuality: 4,
    attendance: 5,
    teamwork: 5,
  });

  const overall = (scores.outputQuality + scores.attendance + scores.teamwork) / 3;
  const lowDim = DIMENSIONS.find((d) => scores[d.key] <= 2);
  const aligned = !lowDim;

  return (
    <div className="crystal-shadow-elevated overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/25 px-5 py-3.5 sm:px-6">
        <div
          className="relative flex rounded-lg bg-muted p-0.5"
          role="tablist"
          aria-label="Preview view"
        >
          {(["manager", "employee"] as const).map((v) => {
            const active = view === v;
            return (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(v)}
                className={cn(
                  "relative z-10 rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="hero-preview-tab"
                    transition={CRYSTAL_SPRING}
                    className="absolute inset-0 -z-10 rounded-md bg-background shadow-xs"
                  />
                ) : null}
                {v} view
              </button>
            );
          })}
        </div>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          December 2026
        </span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {view === "manager" ? (
          <motion.div
            key="manager"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: CRYSTAL_EASE }}
            className="grid gap-5 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar className="bg-primary/10">
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    AM
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-heading text-base font-semibold text-foreground">
                    Arjun Mehta
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Senior Cold Chain Associate
                  </p>
                </div>
              </div>
              <ScoreBadge score={overall} showBandLabel />
            </div>

            <div className="grid gap-3.5 rounded-xl border border-border/80 bg-muted/20 p-3.5 sm:gap-3 sm:p-4">
              {DIMENSIONS.map((dim) => (
                <div
                  key={dim.key}
                  className="grid grid-cols-1 gap-1.5 sm:grid-cols-[7.75rem_1fr] sm:items-center sm:gap-3"
                >
                  <span className="text-xs font-medium text-muted-foreground">
                    {dim.label}
                  </span>
                  <div className="flex gap-1.5" role="radiogroup" aria-label={dim.label}>
                    {[1, 2, 3, 4, 5].map((n) => {
                      const selected = scores[dim.key] === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${dim.label} ${n} of 5`}
                          onClick={() => setScores((s) => ({ ...s, [dim.key]: n }))}
                          className={cn(
                            "relative z-10 h-9 flex-1 rounded-md border font-mono text-xs font-semibold tabular-nums transition-colors sm:h-8",
                            selected
                              ? "border-transparent text-white"
                              : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                          )}
                        >
                          {selected ? (
                            <motion.span
                              layoutId={`hero-score-${dim.key}`}
                              transition={CRYSTAL_SPRING}
                              className="absolute inset-0 -z-10 rounded-md"
                              style={{ backgroundColor: dim.chartVar }}
                            />
                          ) : null}
                          {n}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <p className="border-l-2 border-primary/35 pl-3.5 text-[0.84rem] leading-relaxed text-foreground/90">
              “Led the cryo-sensor calibration across Dock B with zero excursion alarms
              and mentored two new hires through certification.”
            </p>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={aligned ? "aligned" : `warn-${lowDim?.key}-${scores[lowDim!.key]}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: CRYSTAL_EASE }}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed",
                  aligned
                    ? "border-score-exceptional/30 bg-score-exceptional/8 text-score-exceptional"
                    : "border-score-watch/35 bg-score-watch/8 text-score-watch",
                )}
                role="status"
              >
                <HugeiconsIcon
                  icon={aligned ? CheckmarkCircle02Icon : AlertCircleIcon}
                  strokeWidth={2}
                  className="mt-0.5 size-4 shrink-0"
                />
                <span className="text-foreground/85">
                  {aligned ? (
                    <>
                      <span className="font-medium text-foreground">
                        Scores and feedback align.
                      </span>{" "}
                      Ready to publish check-in.
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-foreground">
                        Alignment check:
                      </span>{" "}
                      {lowDim?.label} is {scores[lowDim!.key]}/5 — mention it in your
                      written note before saving.
                    </>
                  )}
                </span>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key="employee"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: CRYSTAL_EASE }}
            className="grid gap-5 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar className="bg-primary/10">
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    AM
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-heading text-base font-semibold text-foreground">
                    Arjun Mehta
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Performance trajectory
                  </p>
                </div>
              </div>
              <ScoreBadge score={4.67} showBandLabel />
            </div>

            <Sparkline />

            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border">
              {DIMENSIONS.map((d) => (
                <div key={d.key} className="bg-muted/20 px-2 py-2.5 text-center sm:px-3">
                  <p className="flex items-center justify-center gap-1 text-[0.65rem] text-muted-foreground sm:gap-1.5 sm:text-[0.68rem]">
                    <span
                      className="size-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: d.chartVar }}
                      aria-hidden
                    />
                    <span className="truncate">{d.label}</span>
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
                    {d.key === "outputQuality" ? "4" : "5"} / 5
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-1.5 border-t border-border pt-4">
              <p className="text-xs font-medium text-muted-foreground">
                Latest feedback from Priya Sharma
              </p>
              <p className="border-l-2 border-primary/35 pl-3.5 text-[0.84rem] leading-relaxed text-foreground/90">
                “Led the cryo-sensor calibration across Dock B with zero excursion alarms
                and mentored two new hires through certification.”
              </p>
            </div>

            <Button
              variant="outline"
              size="lg"
              className="w-full"
              render={<Link href="/login/employee" />}
            >
              Open employee timeline
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
