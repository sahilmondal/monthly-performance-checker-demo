import { Suspense } from "react";
import { io } from "next/cache";
import { TeamDirectory } from "@/components/manager/team-directory";
import { currentMonth } from "@/components/shared/api-client";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function TeamSkeleton() {
  return (
    <div className="grid gap-6" aria-label="Loading team directory">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-80 animate-pulse rounded bg-muted" />
        </div>
        <div className="flex gap-2.5">
          <div className="h-9 w-36 animate-pulse rounded-lg bg-muted" />
          <div className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
      <div className="h-24 animate-pulse rounded-xl bg-muted" />
      <div className="h-9 animate-pulse rounded-lg bg-muted" />
      <div className="h-96 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

async function TeamLoader({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  await io();
  const monthParam = Array.isArray(sp.month) ? sp.month[0] : sp.month;
  const month =
    monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam) ? monthParam : currentMonth();
  return <TeamDirectory initialMonth={month} />;
}

export default function ManagerTeamPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<TeamSkeleton />}>
      <TeamLoader searchParams={searchParams} />
    </Suspense>
  );
}
