import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CrystalLogo } from "@/components/brand/crystal-logo";
import { ThemeToggle } from "@/components/shell/theme-toggle";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Crystal People home">
          <CrystalLogo showTagline />
        </Link>
        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Portals">
          <Button
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex"
            render={<Link href="/login/manager" />}
          >
            Manager Portal
          </Button>
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/login/employee" />}
          >
            Employee Portal
          </Button>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
