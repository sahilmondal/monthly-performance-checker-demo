"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  SparklesIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { CrystalMark } from "@/components/brand/crystal-logo";
import { CRYSTAL_EASE, CRYSTAL_SPRING, ScrollReveal } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 1. Interactive 3-Stage Monthly Rhythm                              */
/* ------------------------------------------------------------------ */

const STAGES = [
  {
    id: "scoring",
    tag: "Calibration",
    title: "Score the work that drives the floor",
    description:
      "Every employee is reviewed monthly across Output Quality, Attendance, and Teamwork on one transparent 1–5 scale, keeping expectations fair across shifts.",
  },
  {
    id: "ai",
    tag: "AI Coaching",
    title: "Turn quick shift notes into clear guidance",
    description:
      "Capture rough observations in seconds, draft constructive feedback with AI, and automatically catch score–comment mismatches before publishing.",
  },
  {
    id: "growth",
    tag: "Growth Loop",
    title: "Replace annual surprises with steady momentum",
    description:
      "Each check-in lands directly on the employee’s timeline alongside focused 30-day micro-goals so everyone knows what good looks like next month.",
  },
] as const;

const DEPT_METRICS = [
  { name: "Quality & Compliance", score: 4.75, pct: 95, color: "var(--score-exceptional)" },
  { name: "Cold Chain Ops", score: 4.52, pct: 90, color: "var(--chart-1)" },
  { name: "Warehouse & Inventory", score: 4.28, pct: 86, color: "var(--chart-2)" },
  { name: "Fleet & Dispatch", score: 4.05, pct: 81, color: "var(--chart-3)" },
];

const MICRO_GOALS_DEMO = [
  { id: "g1", title: "Close morning dock handoff logs by 08:15", dim: "Attendance", color: "var(--chart-2)" },
  { id: "g2", title: "Complete Dock B sensor verification checklist", dim: "Output Quality", color: "var(--chart-1)" },
  { id: "g3", title: "Pair with new associate on afternoon shift", dim: "Teamwork", color: "var(--chart-3)" },
];

export function MonthlyRhythmStage() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [checkedGoals, setCheckedGoals] = React.useState<Record<string, boolean>>({
    g1: true,
    g2: true,
    g3: false,
  });

  const toggleGoal = (id: string) => {
    setCheckedGoals((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="workflow"
      className="scroll-mt-24 border-b border-border/80"
      aria-label="The monthly performance rhythm"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 sm:py-24 lg:py-28">
        <ScrollReveal className="max-w-2xl">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Designed around how teams actually work
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Three connected stages take a check-in from quick shift notes to measurable
            month-over-month progress.
          </p>
        </ScrollReveal>

        <div className="mt-10 grid items-center gap-8 lg:mt-14 lg:grid-cols-[0.88fr_1.12fr] lg:gap-14">
          {/* Interactive stage selector */}
          <div className="grid gap-2" role="tablist" aria-label="Workflow stages">
            {STAGES.map((stage, idx) => {
              const active = activeIndex === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    "relative rounded-2xl border p-4 text-left transition-colors sm:p-5",
                    active
                      ? "border-border bg-card shadow-xs"
                      : "border-transparent bg-transparent hover:bg-muted/40",
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="landing-stage-rail"
                      transition={CRYSTAL_SPRING}
                      aria-hidden
                      className="absolute top-4 bottom-4 left-0 w-1 rounded-r-full bg-primary"
                    />
                  ) : null}

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "font-mono text-xs font-medium transition-colors",
                        active ? "text-primary" : "text-muted-foreground",
                      )}
                    >
                      {stage.tag}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      0{idx + 1}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-heading text-base font-semibold text-foreground sm:text-lg">
                    {stage.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {stage.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Morphing interactive stage canvas */}
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
            <div
              aria-hidden
              className="crystal-grid-surface pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_80%)]"
            />

            <div className="relative min-h-[21rem] sm:min-h-[23rem]">
              <AnimatePresence mode="wait" initial={false}>
                {activeIndex === 0 ? (
                  <motion.div
                    key="stage-scoring"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: CRYSTAL_EASE }}
                    className="grid gap-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Department calibration</p>
                        <p className="mt-0.5 font-heading text-lg font-semibold text-foreground">
                          Cross-team benchmark
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/40 px-3 py-1.5 text-right">
                        <p className="text-[0.65rem] text-muted-foreground">Org average</p>
                        <p className="font-mono text-base font-semibold tabular-nums text-foreground">
                          4.40 <span className="text-xs font-normal text-muted-foreground">/ 5</span>
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4">
                      {DEPT_METRICS.map((dept, i) => (
                        <div key={dept.name} className="grid gap-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-foreground">{dept.name}</span>
                            <span className="font-mono font-semibold tabular-nums text-foreground">
                              {dept.score.toFixed(2)}
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <motion.div
                              className="h-full rounded-full"
                              style={{ backgroundColor: dept.color }}
                              initial={{ width: 0 }}
                              animate={{ width: `${dept.pct}%` }}
                              transition={{
                                duration: 0.55,
                                delay: i * 0.07,
                                ease: CRYSTAL_EASE,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-muted/25 text-center">
                      <div className="px-2 py-2.5">
                        <p className="text-[0.68rem] text-muted-foreground">Output</p>
                        <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                          4.45
                        </p>
                      </div>
                      <div className="px-2 py-2.5">
                        <p className="text-[0.68rem] text-muted-foreground">Attendance</p>
                        <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                          4.32
                        </p>
                      </div>
                      <div className="px-2 py-2.5">
                        <p className="text-[0.68rem] text-muted-foreground">Teamwork</p>
                        <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
                          4.43
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ) : activeIndex === 1 ? (
                  <motion.div
                    key="stage-ai"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: CRYSTAL_EASE }}
                    className="grid gap-4"
                  >
                    <div className="rounded-xl border border-border bg-muted/35 p-4">
                      <p className="text-xs font-medium text-muted-foreground">
                        Manager shorthand notes
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {[
                          "Strong dock turnaround",
                          "2 late morning starts",
                          "Briefed night shift cleanly",
                        ].map((chip) => (
                          <span
                            key={chip}
                            className="rounded-md border border-border bg-background px-2.5 py-1 text-xs text-foreground"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-3 py-1">
                      <span className="h-px flex-1 bg-border" />
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
                        <CrystalMark className="size-4" />
                        AI Review Assistant
                      </span>
                      <span className="h-px flex-1 bg-border" />
                    </div>

                    <div className="rounded-xl border border-primary/25 bg-card p-4">
                      <p className="text-sm leading-relaxed text-foreground/90">
                        “Dock turnaround stayed inside SLA all month and your shift handovers
                        were clear and thorough. Work on tightening morning arrival punctuality
                        so the opening crew starts on time.”
                      </p>
                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-score-exceptional">
                          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4" />
                          Aligned with 4 / 2 / 4 scores
                        </span>
                        <span className="font-mono text-[0.7rem] text-muted-foreground">
                          Ready to publish
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="stage-growth"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: CRYSTAL_EASE }}
                    className="grid gap-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
                      <div>
                        <p className="text-xs text-muted-foreground">30-day Growth Brief</p>
                        <p className="mt-0.5 font-heading text-lg font-semibold text-foreground">
                          Actionable next steps
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-score-exceptional/30 bg-score-exceptional/10 px-2.5 py-0.5 text-xs font-medium text-score-exceptional">
                        Rising trajectory
                      </span>
                    </div>

                    <div className="grid gap-2.5">
                      {MICRO_GOALS_DEMO.map((goal) => {
                        const done = checkedGoals[goal.id];
                        return (
                          <button
                            key={goal.id}
                            type="button"
                            onClick={() => toggleGoal(goal.id)}
                            aria-pressed={done}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors",
                              done
                                ? "border-score-exceptional/30 bg-score-exceptional/[0.05]"
                                : "border-border bg-background hover:border-primary/35",
                            )}
                          >
                            <span
                              className={cn(
                                "flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                                done
                                  ? "border-score-exceptional bg-score-exceptional text-white"
                                  : "border-input bg-background",
                              )}
                            >
                              {done ? (
                                <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.5} className="size-3.5" />
                              ) : null}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "block text-sm font-medium transition-colors",
                                  done ? "text-muted-foreground line-through" : "text-foreground",
                                )}
                              >
                                {goal.title}
                              </span>
                              <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                <span
                                  className="size-1.5 rounded-full"
                                  style={{ backgroundColor: goal.color }}
                                  aria-hidden
                                />
                                {goal.dim}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Tap a micro-goal to preview how employees track their 30-day focus areas.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Kinetic Discipline Ribbon                                       */
/* ------------------------------------------------------------------ */

const MARQUEE_ITEMS = [
  "Output Quality",
  "Attendance",
  "Teamwork",
  "Cold Chain Ops",
  "Fleet & Dispatch",
  "Quality & Compliance",
  "Refrigeration Eng",
  "Warehouse & Inventory",
];

export function KineticDisciplineRibbon() {
  return (
    <div
      className="overflow-hidden border-b border-border/80 bg-muted/20 py-4 select-none"
      aria-label="Tracked dimensions and departments"
    >
      <div className="crystal-marquee-track items-center">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={dup === 1}>
            {MARQUEE_ITEMS.map((item) => (
              <span
                key={`${dup}-${item}`}
                className="flex items-center gap-8 font-heading text-sm font-medium tracking-tight text-muted-foreground sm:text-base"
              >
                <span>{item}</span>
                <span className="size-1.5 rotate-45 rounded-[1px] bg-primary/45" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Asymmetric Editorial Bento + Interactive 1–5 Rubric Explorer    */
/* ------------------------------------------------------------------ */

const RUBRIC_BANDS = [
  {
    score: 1,
    label: "Critical",
    color: "var(--score-critical)",
    summary: "Immediate operational or safety gap affecting shift reliability.",
    action: "Schedule a documented 1:1 and set a weekly recovery checkpoint.",
  },
  {
    score: 2,
    label: "Needs work",
    color: "var(--score-watch)",
    summary: "Inconsistent execution or missed handoffs below shift standard.",
    action: "Name the specific gap in written feedback with one clear habit fix.",
  },
  {
    score: 3,
    label: "Meets standard",
    color: "var(--muted-foreground)",
    summary: "Dependable daily execution within SLA with normal supervision.",
    action: "Acknowledge reliability and suggest one stretch area for next month.",
  },
  {
    score: 4,
    label: "Strong",
    color: "var(--score-strong)",
    summary: "Proactive ownership, clean handoffs, and consistent accuracy.",
    action: "Highlight standout moments and encourage cross-shift mentoring.",
  },
  {
    score: 5,
    label: "Exceptional",
    color: "var(--score-exceptional)",
    summary: "Sets the department benchmark and elevates the entire crew.",
    action: "Recognize explicitly in the check-in and share practices team-wide.",
  },
] as const;

export function WorkspaceBentoShowcase() {
  const [selectedBand, setSelectedBand] = React.useState<number>(4);
  const activeBand = RUBRIC_BANDS.find((b) => b.score === selectedBand) ?? RUBRIC_BANDS[3];

  return (
    <section
      id="workspaces"
      className="scroll-mt-24 border-b border-border/80 bg-muted/15"
      aria-label="Workspaces and calibration rubric"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8 sm:py-24 lg:py-28">
        <ScrollReveal className="max-w-2xl">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Two tailored workspaces, one source of truth
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Built for operations managers running fast monthly cycles and employees tracking
            their growth.
          </p>
        </ScrollReveal>

        <div className="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-12">
          {/* Manager wide card */}
          <ScrollReveal className="lg:col-span-7">
            <div className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/35 sm:p-8">
              <div className="grid gap-6 sm:grid-cols-[1fr_0.95fr] sm:items-center">
                <div>
                  <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    Manager Review Studio
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    Move smoothly across your entire roster, draft constructive notes from
                    shorthand observations, and surface who needs a 1:1 with AI Team Pulse.
                  </p>
                  <div className="mt-6">
                    <Button size="lg" className="h-10 px-4" render={<Link href="/login/manager" />}>
                      Enter Manager Portal
                      <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" />
                    </Button>
                  </div>
                </div>

                {/* Layered mini radar preview */}
                <div className="grid gap-2.5 rounded-xl border border-border bg-muted/25 p-3.5 transition-transform duration-300 group-hover:-translate-y-0.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">AI Team Pulse</span>
                    <span className="inline-flex items-center gap-1 text-primary">
                      <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3.5" />
                      Active
                    </span>
                  </div>
                  <div className="rounded-lg border border-score-watch/30 bg-score-watch/8 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                        <HugeiconsIcon
                          icon={AlertCircleIcon}
                          strokeWidth={2}
                          className="size-3.5 shrink-0 text-score-watch"
                        />
                        Follow-up suggested
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-score-watch">
                        3.00
                      </span>
                    </div>
                    <p className="mt-1 text-[0.72rem] leading-relaxed text-muted-foreground">
                      Attendance dipped from 4 to 2 on morning dock shifts.
                    </p>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs">
                    <span className="text-muted-foreground">Monthly completion</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                      14 / 20
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Employee card */}
          <ScrollReveal delay={0.08} className="lg:col-span-5">
            <div className="group flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/35 sm:p-8">
              <div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 px-4 py-3 transition-transform duration-300 group-hover:-translate-y-0.5">
                  <div>
                    <p className="text-[0.68rem] text-muted-foreground">Latest trajectory</p>
                    <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
                      4.67 <span className="text-xs font-normal text-muted-foreground">/ 5</span>
                    </p>
                  </div>
                  <span className="rounded-full border border-score-exceptional/30 bg-score-exceptional/10 px-2.5 py-0.5 font-mono text-xs font-medium text-score-exceptional">
                    +0.34 MoM
                  </span>
                </div>

                <h3 className="mt-6 font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  Employee Timeline
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Every monthly review, dimension breakdown, and manager note stays in one
                  clear personal record alongside three practical 30-day goals.
                </p>
              </div>

              <div className="mt-6">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-10 px-4"
                  render={<Link href="/login/employee" />}
                >
                  Open Employee Portal
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" />
                </Button>
              </div>
            </div>
          </ScrollReveal>

          {/* Interactive 1–5 Rubric Explorer */}
          <ScrollReveal id="rubric" delay={0.14} className="scroll-mt-24 lg:col-span-12">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-12">
                <div>
                  <h3 className="font-heading text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                    Explore the 1–5 scoring rubric
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Select any score band to see how ratings translate into clear expectations
                    and coaching actions.
                  </p>

                  <div
                    className="mt-5 grid grid-cols-5 gap-1.5 sm:gap-2"
                    role="radiogroup"
                    aria-label="Rubric score explorer"
                  >
                    {RUBRIC_BANDS.map((band) => {
                      const active = band.score === selectedBand;
                      return (
                        <button
                          key={band.score}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setSelectedBand(band.score)}
                          className={cn(
                            "relative z-10 flex flex-col items-center justify-center rounded-xl border py-2.5 transition-colors",
                            active
                              ? "border-transparent text-white shadow-sm"
                              : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                          )}
                        >
                          {active ? (
                            <motion.span
                              layoutId="rubric-band-pill"
                              transition={CRYSTAL_SPRING}
                              className="absolute inset-0 -z-10 rounded-xl"
                              style={{ backgroundColor: band.color }}
                            />
                          ) : null}
                          <span className="font-mono text-base font-semibold tabular-nums">
                            {band.score}
                          </span>
                          <span className="mt-0.5 hidden text-[0.65rem] font-medium sm:inline">
                            {band.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeBand.score}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: CRYSTAL_EASE }}
                    className="rounded-xl border border-border bg-muted/25 p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: activeBand.color }}
                          aria-hidden
                        />
                        <span className="font-heading text-base font-semibold text-foreground">
                          {activeBand.score} / 5 — {activeBand.label}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-foreground/90">
                      {activeBand.summary}
                    </p>
                    <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground">Recommended follow-up:</span>{" "}
                      {activeBand.action}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
