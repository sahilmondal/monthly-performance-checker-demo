import { cn } from "@/lib/utils";
import { DIMENSION_LABELS, fmtScore } from "@/components/shared/api-client";

type Dims = {
  outputQuality: number | null | undefined;
  attendance: number | null | undefined;
  teamwork: number | null | undefined;
};

const ROWS: Array<{ key: keyof Dims; label: string; chartVar: string }> = [
  { key: "outputQuality", label: DIMENSION_LABELS.outputQuality, chartVar: "var(--chart-1)" },
  { key: "attendance", label: DIMENSION_LABELS.attendance, chartVar: "var(--chart-2)" },
  { key: "teamwork", label: DIMENSION_LABELS.teamwork, chartVar: "var(--chart-3)" },
];

function Meter({
  value,
  colorVar,
  compact,
}: {
  value: number | null | undefined;
  colorVar: string;
  compact?: boolean;
}) {
  const pct = value === null || value === undefined ? 0 : Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span
      className={cn(
        "relative block overflow-hidden rounded-full bg-muted",
        compact ? "h-1.5" : "h-2",
      )}
      role="img"
      aria-label={value == null ? "Not scored" : `${value} out of 5`}
    >
      <span
        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300"
        style={{ width: `${pct}%`, backgroundColor: colorVar }}
      />
      {[20, 40, 60, 80].map((p) => (
        <span
          key={p}
          className="absolute inset-y-0 w-px bg-background/70"
          style={{ left: `${p}%` }}
        />
      ))}
    </span>
  );
}

export function ScoreDimensionBars({
  scores,
  className,
  compact = false,
  showValues = true,
}: {
  scores: Dims;
  className?: string;
  compact?: boolean;
  showValues?: boolean;
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      {ROWS.map((row) => {
        const v = scores[row.key];
        return (
          <div key={row.key} className="grid grid-cols-[7.5rem_1fr_2.2rem] items-center gap-2.5 sm:grid-cols-[8.5rem_1fr_2.6rem]">
            <span className="truncate text-xs text-muted-foreground">{row.label}</span>
            <Meter value={v} colorVar={row.chartVar} compact={compact} />
            {showValues ? (
              <span className="text-right font-mono text-xs font-medium tabular-nums text-foreground">
                {v == null ? "—" : `${fmtScore(v, Number.isInteger(v) ? 0 : 1)}`}
                <span className="text-muted-foreground">/5</span>
              </span>
            ) : (
              <span />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Single-dimension meter used in timelines and directory rows. */
export function DimensionMeter({
  label,
  value,
  colorVar,
  className,
}: {
  label: string;
  value: number | null | undefined;
  colorVar: string;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-1", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="font-mono text-xs font-medium tabular-nums">
          {value == null ? "—" : fmtScore(value, Number.isInteger(value) ? 0 : 1)}
          <span className="text-muted-foreground">/5</span>
        </span>
      </div>
      <Meter value={value} colorVar={colorVar} />
    </div>
  );
}
