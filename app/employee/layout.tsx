import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import {
  DashboardShell,
  DashboardShellSkeleton,
} from "@/components/shell/dashboard-shell";

async function EmployeeGuard({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login/employee");
  if (session.role !== "employee") {
    redirect(session.role === "manager" ? "/manager" : "/login");
  }
  return <DashboardShell session={session}>{children}</DashboardShell>;
}

export default function EmployeeLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <EmployeeGuard>{children}</EmployeeGuard>
    </Suspense>
  );
}
