"use client";

import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  CheckmarkCircle02Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { ScoreBadge } from "@/components/shared/score-badge";
import { DeltaPill } from "@/components/shared/delta-pill";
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
  const w = 260;
  const h = 64;
  const min = 3.4;
  const max = 5;
  const pts = EMPLOYEE_MONTHS.map((d, i) => {
    const x = 8 + (i * (w - 16)) / (EMPLOYEE_MONTHS.length - 1);
    const y = h - 8 - ((d.overall - min) / (max - min)) * (h - 16);
    return [x, y] as const;
  });
  const path = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Score trajectory rising from 4.0 to 4.67">
        <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="3.5" fill="var(--background)" stroke="var(--primary)" strokeWidth="2" />
            <text x={x} y={h - 0} textAnchor="middle" fontSize="0" fill="transparent">
              {EMPLOYEE_MONTHS[i].month}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-1">
        {EMPLOYEE_MONTHS.map((d) => (
          <span key={d.month} className="flex flex-col items-center gap-0.5">
            <span className="font-mono text-[0.7rem] tabular-nums text-muted-foreground">{d.overall.toFixed(2)}</span>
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
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(15,23,34,0.06),0_16px_40px_-24px_rgba(15,23,34,0.25)]">
      <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
        <div className="flex rounded-lg bg-muted p-0.5" role="tablist" aria-label="Preview view">
          {(["manager", "employee"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors",
                view === v
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v} view
            </button>
          ))}
        </div>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">Dec 2026</span>
      </div>

      {view === "manager" ? (
        <div className="px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-heading text-base font-semibold">Arjun Mehta</p>
              <p className="text-xs text-muted-foreground">Cold Chain Ops · CNC-004</p>
            </div>
            <ScoreBadge score={overall} showBandLabel />
          </div>

          <div className="mt-4 grid gap-3">
            {DIMENSIONS.map((dim) => (
              <div key={dim.key} className="grid grid-cols-[6.8rem_1fr] items-center gap-3 sm:grid-cols-[8rem_1fr]">
                <span className="text-xs leading-tight text-muted-foreground">{dim.label}</span>
                <div className="flex gap-1" role="radiogroup" aria-label={dim.label}>
                  {[1, 2, 3, 4, 5].map((n) => {
                    const selected = scores[dim.key] === n;
                    return (
                      <button
                        key={n}
                        role="radio"
                        aria-checked={selected}
                        aria-label={`${dim.label} ${n} of 5`}
                        onClick={() => setScores((s) => ({ ...s, [dim.key]: n }))}
                        className={cn(
                          "h-8 flex-1 rounded-md border font-mono text-xs font-semibold tabular-nums transition-colors",
                          selected
                            ? "border-transparent text-white"
                            : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                        )}
                        style={selected ? { backgroundColor: dim.chartVar } : undefined}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">Live overall</span>
            <span className="font-mono text-sm font-semibold tabular-nums">
              {overall.toFixed(2)} <span className="font-normal text-muted-foreground">/ 5.00</span>
            </span>
          </div>

          <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2.5 text-[0.82rem] leading-relaxed text-foreground/90">
            “Led the new cryo-sensor calibration across Dock B. Zero excursion alarms this month and
            mentored two new hires through certification.”
          </p>

          <div
            className={cn(
              "mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[0.8rem] leading-snug",
              aligned
                ? "border-score-exceptional/30 bg-score-exceptional/10 text-score-exceptional"
                : "border-score-watch/35 bg-score-watch/10 text-score-watch",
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
                  <span className="font-medium text-foreground">Scores and feedback are aligned.</span>{" "}
                  Ready to save this check-in.
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">One thing to add:</span> {lowDim?.label} is{" "}
                  {scores[lowDim!.key]}/5 — mention it in the feedback so the note matches the score.
                </>
              )}
            </span>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[0.72rem] text-muted-foreground">
            <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-3.5 text-primary" />
            Try it — lower Attendance to 2 and watch the alignment check respond.
          </p>
        </div>
      ) : (
        <div className="px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-heading text-base font-semibold">Arjun Mehta</p>
              <p className="text-xs text-muted-foreground">Your performance trajectory</p>
            </div>
            <ScoreBadge score={4.67} showBandLabel />
          </div>

          <div className="mt-4">
            <Sparkline />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <DeltaPill delta={0.34} suffix="vs Nov" />
            <span className="text-xs text-muted-foreground">Strongest month yet — Output Quality 4, Attendance 5, Teamwork 5.</span>
          </div>

          <div className="mt-4 grid gap-2 border-t border-border pt-3">
            <p className="text-xs font-medium text-muted-foreground">Latest feedback · Priya Sharma, Dec 2026</p>
            <p className="text-[0.82rem] leading-relaxed text-foreground/90">
              “Led the new cryo-sensor calibration across Dock B. Zero excursion alarms this month
              and mentored two new hires through certification.”
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="mt-4 w-full"
            render={<a href="/login/employee" />}
          >
            View your full timeline
          </Button>
        </div>
      )}
    </div>
  );
}
