import { Suspense } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  Briefcase01Icon,
  CheckmarkCircle02Icon,
  ProfileIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getSession } from "@/lib/auth/session";

async function ActiveSessionBanner() {
  const session = await getSession();
  if (!session) return null;
  const href = session.role === "manager" ? "/manager" : "/employee";
  return (
    <div className="mb-8 flex flex-col items-start justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3.5 sm:flex-row sm:items-center">
      <p className="flex items-center gap-2 text-sm text-foreground">
        <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4 shrink-0 text-primary" />
        <span>
          Signed in as <span className="font-medium">{session.name}</span>{" "}
          <span className="capitalize text-muted-foreground">({session.role})</span>
        </span>
      </p>
      <div className="flex gap-2">
        <Button size="sm" render={<Link href={href} />}>
          Go to dashboard
        </Button>
        <Button variant="outline" size="sm" render={<Link href="/login?switch=1" />}>
          Switch account
        </Button>
      </div>
    </div>
  );
}

const ROLES = [
  {
    icon: Briefcase01Icon,
    title: "Manager Portal",
    subtitle: "Operations & Team Lead",
    href: "/login/manager",
    cta: "Sign in as manager",
    points: [
      "Score all 20 team members each month",
      "Draft feedback and check score alignment with Gemini",
      "Review Team Pulse insights and follow-ups",
    ],
  },
  {
    icon: ProfileIcon,
    title: "Employee Portal",
    subtitle: "Team Member",
    href: "/login/employee",
    cta: "Sign in as employee",
    points: [
      "See every monthly score and manager comment",
      "Follow your trajectory across dimensions",
      "Get a Personal Growth Brief with 30-day goals",
    ],
  },
];

export default function LoginGatewayPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={null}>
        <ActiveSessionBanner />
      </Suspense>

      <div className="max-w-xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/45 px-3 py-1 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          Quick sign-in enabled for testing
        </div>
        <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Choose how you sign in
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Crystal People keeps manager and employee portals separate. Pick your role below —
          1-click quick sign-ins are included for fast testing alongside email &amp; passcode.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {ROLES.map((role) => (
          <Card
            key={role.href}
            className="flex flex-col transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
          >
            <CardHeader>
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <HugeiconsIcon icon={role.icon} strokeWidth={1.8} className="size-5" />
              </div>
              <CardTitle className="mt-2">{role.title}</CardTitle>
              <CardDescription>{role.subtitle}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <ul className="grid flex-1 gap-2 text-sm leading-relaxed text-muted-foreground">
                {role.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="mt-[0.45rem] size-1 shrink-0 rounded-full bg-primary" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
              <Button className="mt-6 w-full" render={<Link href={role.href} />}>
                {role.cta}
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        New here? Start on the{" "}
        <Link href="/" className="font-medium text-primary underline-offset-4 hover:underline">
          overview page
        </Link>{" "}
        to see how a monthly check-in works.
      </p>
    </div>
  );
}
