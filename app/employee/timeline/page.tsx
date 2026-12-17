import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { FeedbackTimeline } from "@/components/employee/feedback-timeline";

function TimelineSkeleton() {
  return (
    <div className="grid gap-6" aria-label="Loading your timeline">
      <div className="grid gap-2">
        <div className="h-7 w-56 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-80 animate-pulse rounded bg-muted" />
      </div>
      <div className="grid gap-4 pl-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-44 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </div>
  );
}

async function TimelineLoader() {
  const session = await getSession();
  if (!session) redirect("/login/employee");
  if (session.role !== "employee") redirect("/manager");
  return (
    <FeedbackTimeline
      userId={session.userId}
      userName={session.name}
      department={session.department}
    />
  );
}

export default function EmployeeTimelinePage() {
  return (
    <Suspense fallback={<TimelineSkeleton />}>
      <TimelineLoader />
    </Suspense>
  );
}
