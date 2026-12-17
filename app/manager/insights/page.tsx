import { Suspense } from "react";
import { io } from "next/cache";
import { TeamInsightsView } from "@/components/manager/team-insights-view";
import { currentMonth } from "@/components/shared/api-client";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function InsightsSkeleton() {
  return (
    <div className="grid gap-6" aria-label="Loading team insights">
      <div className="grid gap-2">
        <div className="h-7 w-52 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-80 animate-pulse rounded bg-muted" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

async function InsightsLoader({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  await io();
  const monthParam = Array.isArray(sp.month) ? sp.month[0] : sp.month;
  const month =
    monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam) ? monthParam : currentMonth();
  return <TeamInsightsView initialMonth={month} />;
}

export default function ManagerInsightsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<InsightsSkeleton />}>
      <InsightsLoader searchParams={searchParams} />
    </Suspense>
  );
}
