import { cn } from "@/lib/utils";
import { fmtScore } from "@/components/shared/api-client";

export type ScoreBand = "exceptional" | "strong" | "watch" | "critical" | "none";

export function scoreBand(score: number | null | undefined): ScoreBand {
  if (score === null || score === undefined || !Number.isFinite(score)) return "none";
  if (score >= 4.5) return "exceptional";
  if (score >= 3.5) return "strong";
  if (score >= 2.5) return "watch";
  return "critical";
}

export const BAND_LABELS: Record<Exclude<ScoreBand, "none">, string> = {
  exceptional: "Exceptional",
  strong: "Strong",
  watch: "Watch",
  critical: "Critical",
};

const BAND_CLASSES: Record<ScoreBand, string> = {
  exceptional:
    "border-score-exceptional/30 bg-score-exceptional/10 text-score-exceptional",
  strong: "border-score-strong/30 bg-score-strong/10 text-score-strong",
  watch: "border-score-watch/35 bg-score-watch/10 text-score-watch",
  critical: "border-score-critical/30 bg-score-critical/10 text-score-critical",
  none: "border-border bg-muted text-muted-foreground",
};

export function bandDotClass(band: ScoreBand): string {
  switch (band) {
    case "exceptional":
      return "bg-score-exceptional";
    case "strong":
      return "bg-score-strong";
    case "watch":
      return "bg-score-watch";
    case "critical":
      return "bg-score-critical";
    default:
      return "bg-muted-foreground/40";
  }
}

export function ScoreBadge({
  score,
  className,
  showBandLabel = false,
  digits = 2,
}: {
  score: number | null | undefined;
  className?: string;
  showBandLabel?: boolean;
  digits?: number;
}) {
  const band = scoreBand(score);
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5",
        BAND_CLASSES[band],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", bandDotClass(band))} aria-hidden />
      <span className="font-mono text-xs font-semibold tabular-nums">
        {band === "none" ? "—" : `${fmtScore(score, digits)} / 5`}
      </span>
      {showBandLabel && band !== "none" ? (
        <span className="hidden text-[0.68rem] font-medium sm:inline">
          {BAND_LABELS[band]}
        </span>
      ) : null}
    </span>
  );
}
