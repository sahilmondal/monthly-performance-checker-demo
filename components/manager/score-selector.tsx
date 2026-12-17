"use client";

import { motion } from "motion/react";
import { CRYSTAL_SPRING } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

const SCALE_LABELS: Record<number, string> = {
  1: "Critical",
  2: "Needs work",
  3: "Meets standard",
  4: "Strong",
  5: "Exceptional",
};

export function ScoreSelector({
  label,
  value,
  onChange,
  chartVar,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  chartVar: string;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">
          <span className="font-mono font-semibold tabular-nums text-foreground">{value}/5</span>
          {" · "}
          {SCALE_LABELS[value]}
        </span>
      </div>
      <div className="flex gap-1.5" role="radiogroup" aria-label={`${label} score`}>
        {[1, 2, 3, 4, 5].map((n) => {
          const selected = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${label}: ${n} of 5 — ${SCALE_LABELS[n]}`}
              disabled={disabled}
              onClick={() => onChange(n)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                  e.preventDefault();
                  onChange(Math.min(5, value + 1));
                } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                  e.preventDefault();
                  onChange(Math.max(1, value - 1));
                }
              }}
              className={cn(
                "relative z-10 h-10 flex-1 rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50",
                selected
                  ? "border-transparent text-white shadow-sm"
                  : "border-border bg-background text-muted-foreground hover:border-foreground/35 hover:text-foreground",
              )}
            >
              {selected ? (
                <motion.span
                  layoutId={`score-pill-${label}`}
                  transition={CRYSTAL_SPRING}
                  className="absolute inset-0 -z-10 rounded-lg"
                  style={{ backgroundColor: chartVar }}
                />
              ) : null}
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
