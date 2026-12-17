import { Suspense } from "react";
import { io } from "next/cache";
import { ReviewStudio } from "@/components/manager/review-studio";
import { currentMonth } from "@/components/shared/api-client";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function PageSkeleton() {
  return (
    <div className="grid gap-6" aria-label="Loading Review Studio">
      <div className="flex items-end justify-between gap-3">
        <div className="grid gap-2">
          <div className="h-7 w-44 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-9 w-44 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="h-24 animate-pulse rounded-xl bg-muted" />
      <div className="grid items-start gap-5 xl:grid-cols-[360px_1fr]">
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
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
  return <ReviewStudio initialMonth={month} initialEmployeeId={employeeParam} />;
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
