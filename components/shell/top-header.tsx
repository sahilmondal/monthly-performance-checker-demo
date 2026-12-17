"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import type { SessionUserLite } from "@/components/shared/api-client";

const TITLES: Record<string, string> = {
  "/manager": "Review Studio",
  "/manager/team": "Team Directory",
  "/manager/insights": "Team Insights",
  "/employee": "Overview",
  "/employee/timeline": "Feedback Timeline",
  "/employee/growth": "Growth Brief",
};

export function TopHeader({ session }: { session: SessionUserLite }) {
  const pathname = usePathname() ?? "";
  const isManager = session.role === "manager";
  const homeHref = isManager ? "/manager" : "/employee";
  const current =
    TITLES[pathname] ??
    Object.entries(TITLES)
      .filter(([k]) => pathname.startsWith(k) && k.length > 1)
      .sort((a, b) => b[0].length - a[0].length)[0]?.[1] ??
    (isManager ? "Review Studio" : "Overview");

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/90 px-4 backdrop-blur-sm sm:px-6">
      <SidebarTrigger className="-ml-1" />
      <Separator
        orientation="vertical"
        className="mr-1 data-vertical:h-4 data-vertical:self-auto"
      />
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem className="hidden md:block">
            <BreadcrumbLink render={<Link href={homeHref} />}>
              Crystal People
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden md:block" />
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate">{current}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <span className="hidden text-sm text-muted-foreground lg:inline">
          {session.name}
          <span className="mx-1.5 text-border">|</span>
          <span className="font-mono text-xs tabular-nums">{session.department}</span>
        </span>
        <Badge variant={isManager ? "default" : "secondary"} className="capitalize">
          {isManager ? "Manager" : "Employee"}
        </Badge>
        <ThemeToggle />
      </div>
    </header>
  );
}
