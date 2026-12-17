import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import {
  DashboardShell,
  DashboardShellSkeleton,
} from "@/components/shell/dashboard-shell";

async function ManagerGuard({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login/manager");
  if (session.role !== "manager") {
    redirect(session.role === "employee" ? "/employee" : "/login");
  }
  return <DashboardShell session={session}>{children}</DashboardShell>;
}

export default function ManagerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <ManagerGuard>{children}</ManagerGuard>
    </Suspense>
  );
}
