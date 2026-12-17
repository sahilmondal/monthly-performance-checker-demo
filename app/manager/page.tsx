import { Suspense } from "react";
import { io } from "next/cache";
import { ReviewStudio } from "@/components/manager/review-studio";
import { currentMonth } from "@/components/shared/api-client";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function PageSkeleton() {
  return (
    <div className="grid gap-6" aria-label="Loading Review Studio">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <div className="h-7 w-44 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-80 animate-pulse rounded bg-muted" />
        </div>
        <div className="flex gap-2.5">
          <div className="h-9 w-36 animate-pulse rounded-lg bg-muted" />
          <div className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
      <div className="h-22 animate-pulse rounded-xl bg-muted" />
      <div className="grid items-start gap-5 xl:grid-cols-[330px_1fr]">
        <div className="h-[32rem] animate-pulse rounded-xl bg-muted" />
        <div className="grid gap-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <div className="size-10 animate-pulse rounded-full bg-muted" />
            <div className="grid gap-1.5">
              <div className="h-4 w-40 animate-pulse rounded bg-muted" />
              <div className="h-3 w-56 animate-pulse rounded bg-muted" />
            </div>
          </div>
          <div className="h-48 animate-pulse rounded-xl bg-muted" />
          <div className="h-36 animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    </div>
  );
}

async function StudioLoader({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  await io();
  const monthParam = Array.isArray(sp.month) ? sp.month[0] : sp.month;
  const employeeParam = Array.isArray(sp.employeeId) ? sp.employeeId[0] : sp.employeeId;
  const month =
    monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam) ? monthParam : currentMonth();
  return (
    <ReviewStudio
      key={`${month}:${employeeParam ?? ""}`}
      initialMonth={month}
      initialEmployeeId={employeeParam}
    />
  );
}

export default function ManagerReviewPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StudioLoader searchParams={searchParams} />
    </Suspense>
  );
}
