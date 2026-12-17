import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { GrowthBriefView } from "@/components/employee/growth-brief-view";

function GrowthSkeleton() {
  return (
    <div className="grid gap-6" aria-label="Loading your Growth Brief">
      <div className="grid gap-2">
        <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-80 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-44 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-36 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </div>
  );
}

async function GrowthLoader() {
  const session = await getSession();
  if (!session) redirect("/login/employee");
  if (session.role !== "employee") redirect("/manager");
  return (
    <GrowthBriefView
      userId={session.userId}
      userName={session.name}
      department={session.department}
    />
  );
}

export default function EmployeeGrowthPage() {
  return (
    <Suspense fallback={<GrowthSkeleton />}>
      <GrowthLoader />
    </Suspense>
  );
}
