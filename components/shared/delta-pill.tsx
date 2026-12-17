import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  MinusSignIcon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

export function DeltaPill({
  delta,
  className,
  suffix = "vs prev month",
}: {
  delta: number | null | undefined;
  className?: string;
  suffix?: string | null;
}) {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) {
    return (
      <span
        className={cn(
          "inline-flex w-fit items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-xs text-muted-foreground",
          className,
        )}
      >
        <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} className="size-3" />
        <span className="font-mono tabular-nums">No prior month</span>
      </span>
    );
  }
  const rounded = Math.round(delta * 100) / 100;
  if (rounded === 0) {
    return (
      <span
        className={cn(
          "inline-flex w-fit items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-xs text-muted-foreground",
          className,
        )}
      >
        <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} className="size-3" />
        <span className="font-mono tabular-nums">0.00</span>
        {suffix ? <span className="hidden sm:inline">{suffix}</span> : null}
      </span>
    );
  }
  const up = rounded > 0;
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums",
        up
          ? "border-score-exceptional/30 bg-score-exceptional/10 text-score-exceptional"
          : "border-score-critical/30 bg-score-critical/10 text-score-critical",
        className,
      )}
    >
      <HugeiconsIcon
        icon={up ? ArrowUp01Icon : ArrowDown01Icon}
        strokeWidth={2}
        className="size-3"
      />
      <span className="font-mono">
        {up ? "+" : ""}
        {rounded.toFixed(2)}
      </span>
      {suffix ? <span className="hidden font-sans font-normal sm:inline">{suffix}</span> : null}
    </span>
  );
}
