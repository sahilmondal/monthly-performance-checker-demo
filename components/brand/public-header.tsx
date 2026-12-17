import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CrystalLogo } from "@/components/brand/crystal-logo";
import { ThemeToggle } from "@/components/shell/theme-toggle";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8">
        <Link
          href="/"
          className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Crystal People home"
        >
          <CrystalLogo />
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2.5" aria-label="Portals">
          <Button
            variant="ghost"
            size="sm"
            className="px-2 text-xs text-muted-foreground hover:text-foreground sm:px-2.5 sm:text-sm"
            render={<Link href="/login/manager" />}
          >
            <span className="sm:hidden">Manager</span>
            <span className="hidden sm:inline">Manager Portal</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="px-2.5 text-xs sm:px-3 sm:text-sm"
            render={<Link href="/login/employee" />}
          >
            <span className="sm:hidden">Employee</span>
            <span className="hidden sm:inline">Employee Portal</span>
          </Button>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
