import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

function DashboardRedirectSkeleton() {
  return (
    <div
      className="grid min-h-svh place-items-center bg-background px-4"
      aria-label="Opening your dashboard"
    >
      <div className="grid justify-items-center gap-3">
        <div className="size-10 animate-pulse rounded-xl bg-muted" />
        <div className="h-4 w-44 animate-pulse rounded bg-muted" />
        <p className="text-sm text-muted-foreground">Opening your dashboard…</p>
      </div>
    </div>
  );
}

async function DashboardRedirect(): Promise<never> {
  const session = await getSession();
  if (!session) return redirect("/login");
  return redirect(session.role === "manager" ? "/manager" : "/employee");
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardRedirectSkeleton />}>
      <DashboardRedirect />
    </Suspense>
  );
}
