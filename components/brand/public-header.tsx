"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  Cancel01Icon,
  Menu01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { CrystalLogo } from "@/components/brand/crystal-logo";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { CRYSTAL_EASE } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

const LANDING_ANCHORS = [
  { label: "Workflow", href: "/#workflow" },
  { label: "Workspaces", href: "/#workspaces" },
];

export function PublicHeader() {
  const pathname = usePathname() ?? "/";
  const isLanding = pathname === "/";
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="pointer-events-none sticky top-0 z-40 w-full px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="pointer-events-auto mx-auto w-full max-w-6xl">
        <div
          className={cn(
            "flex h-14 items-center justify-between gap-3 rounded-2xl border border-border/75 bg-background/75 px-3.5 backdrop-blur-xl backdrop-saturate-150 transition-shadow sm:px-5",
            "shadow-[0_10px_32px_-16px_color-mix(in_oklch,var(--foreground)_16%,transparent)]",
            "dark:border-white/10 dark:bg-card/75 dark:shadow-[0_12px_36px_-14px_rgba(0,0,0,0.65)]",
          )}
        >
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Crystal People home"
          >
            <CrystalLogo />
          </Link>

          {isLanding ? (
            <nav
              className="hidden items-center gap-1 md:flex"
              aria-label="Page sections"
            >
              {LANDING_ANCHORS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : null}

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Desktop portal links */}
            <nav
              className="hidden items-center gap-2 md:flex"
              aria-label="Portals"
            >
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "text-muted-foreground hover:text-foreground",
                  pathname.startsWith("/login/manager") &&
                    "bg-muted text-foreground",
                )}
                render={<Link href="/login/manager" />}
              >
                Manager Portal
              </Button>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "bg-background/60",
                  pathname.startsWith("/login/employee") &&
                    "border-primary/40 bg-primary/10 text-primary",
                )}
                render={<Link href="/login/employee" />}
              >
                Employee Portal
              </Button>
            </nav>

            <ThemeToggle />

            {/* Mobile menu button */}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={
                mobileOpen ? "Close navigation menu" : "Open navigation menu"
              }
              className="md:hidden"
            >
              <HugeiconsIcon
                icon={mobileOpen ? Cancel01Icon : Menu01Icon}
                strokeWidth={2}
                className="size-4.5"
              />
            </Button>
          </div>
        </div>

        {/* Mobile floating glass menu */}
        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: CRYSTAL_EASE }}
              className={cn(
                "mt-2 grid gap-1.5 rounded-2xl border border-border/80 bg-background/90 p-3 backdrop-blur-xl backdrop-saturate-150 md:hidden",
                "shadow-[0_18px_40px_-16px_color-mix(in_oklch,var(--foreground)_22%,transparent)]",
                "dark:border-white/10 dark:bg-card/90",
              )}
            >
              {isLanding ? (
                <div className="grid gap-1 border-b border-border/80 pb-2.5">
                  {LANDING_ANCHORS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-10 items-center justify-between rounded-xl px-3 text-sm font-medium text-foreground/90 transition-colors hover:bg-muted/60"
                    >
                      <span>{item.label}</span>
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        strokeWidth={2}
                        className="size-4 text-muted-foreground"
                      />
                    </Link>
                  ))}
                </div>
              ) : null}

              <div className="grid gap-2 pt-1">
                <Button
                  size="lg"
                  className="h-11 w-full justify-between px-4"
                  render={
                    <Link
                      href="/login/manager"
                      onClick={() => setMobileOpen(false)}
                    />
                  }
                >
                  <span>Manager Portal</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 w-full justify-between px-4"
                  render={
                    <Link
                      href="/login/employee"
                      onClick={() => setMobileOpen(false)}
                    />
                  }
                >
                  <span>Employee Portal</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
                </Button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
