import { cn } from "@/lib/utils";

/**
 * Crystal Group mark: a faceted prism cut from a hexagon, drawn in the
 * Crystal Cobalt / ice-teal spectrum used across the product.
 */
export function CrystalMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label="Crystal Group"
      className={cn("size-8 shrink-0", className)}
    >
      <path d="M16 2 27 9v14L16 30 5 23V9L16 2Z" fill="var(--primary)" />
      <path d="M16 2 27 9 16 15.5 5 9 16 2Z" fill="var(--chart-3)" opacity="0.85" />
      <path d="M16 15.5 27 9v14L16 30V15.5Z" fill="var(--chart-2)" opacity="0.75" />
      <path d="M16 15.5 5 9v14l11 7V15.5Z" fill="#ffffff" opacity="0.22" />
      <path
        d="M16 2v13.5M5 9l11 6.5L27 9M16 15.5V30"
        stroke="#ffffff"
        strokeOpacity="0.55"
        strokeWidth="1"
        fill="none"
      />
    </svg>
  );
}

export function CrystalLogo({
  className,
  showTagline = false,
  compactOnCollapse = false,
}: {
  className?: string;
  showTagline?: boolean;
  compactOnCollapse?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <CrystalMark />
      <span
        className={cn(
          "flex min-w-0 flex-col leading-none",
          compactOnCollapse && "group-data-[collapsible=icon]:hidden",
        )}
      >
        <span className="truncate font-heading text-[1.05rem] font-bold tracking-tight text-foreground">
          Crystal People
        </span>
        {showTagline ? (
          <span className="mt-1 truncate text-[0.68rem] font-medium text-muted-foreground">
            Crystal Group · Cold Chain Operations
          </span>
        ) : null}
      </span>
    </span>
  );
}
