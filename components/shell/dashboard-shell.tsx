"use client";

import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { TopHeader } from "@/components/shell/top-header";
import type { SessionUserLite } from "@/components/shared/api-client";

export function DashboardShell({
  session,
  children,
}: {
  session: SessionUserLite;
  children: ReactNode;
}) {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "16.5rem",
          "--sidebar-width-icon": "3.75rem",
        } as React.CSSProperties
      }
    >
      <AppSidebar session={session} />
      <SidebarInset className="min-w-0 overflow-x-hidden">
        <TopHeader session={session} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

/** Fallback shown while the session resolves inside <Suspense>. */
export function DashboardShellSkeleton() {
  return (
    <div className="flex min-h-svh w-full" aria-label="Loading workspace">
      <div className="hidden w-66 shrink-0 flex-col gap-3 border-r border-border bg-sidebar p-4 md:flex">
        <div className="h-9 animate-pulse rounded-lg bg-muted" />
        <div className="mt-2 grid gap-1.5">
          <div className="h-8 animate-pulse rounded-md bg-muted" />
          <div className="h-8 animate-pulse rounded-md bg-muted" />
          <div className="h-8 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="mt-auto h-16 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center gap-3 border-b border-border px-4 sm:px-6">
          <div className="size-8 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          <div className="ml-auto h-6 w-24 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="mx-auto grid w-full max-w-[1440px] gap-4 px-4 py-6 sm:px-6 lg:px-8">
          <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
          <div className="grid gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
          <div className="h-96 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    </div>
  );
}
