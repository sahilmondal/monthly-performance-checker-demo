import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { OverviewView } from "@/components/employee/overview-view";

function OverviewSkeleton() {
  return (
    <div className="grid gap-6" aria-label="Loading your overview">
      <div className="grid gap-2">
        <div className="h-7 w-52 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-64 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-44 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}

async function OverviewLoader() {
  const session = await getSession();
  if (!session) redirect("/login/employee");
  if (session.role !== "employee") redirect("/manager");
  return (
    <OverviewView
      userId={session.userId}
      userName={session.name}
      department={session.department}
    />
  );
}

export default function EmployeeOverviewPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <OverviewLoader />
    </Suspense>
  );
}
