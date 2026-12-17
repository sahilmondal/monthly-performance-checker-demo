import type { Metadata } from "next";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { ManagerLoginForm } from "@/components/auth/manager-login-form";

export const metadata: Metadata = { title: "Manager sign-in" };

const MANAGER_POINTS = [
  "Score Output Quality, Attendance, and Teamwork for all 20 team members",
  "Draft feedback from rough notes and verify score–comment alignment before saving",
  "Track completion, trends, and flagged follow-ups in Team Insights",
];

export default function ManagerLoginPage() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
      <div className="max-w-md">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" />
          All sign-in options
        </Link>
        <h1 className="mt-6 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Manager Portal
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Sign in as Priya Sharma, Operations Manager, to run December check-ins for the
          cold-chain team.
        </p>
        <ul className="mt-6 grid gap-3">
          {MANAGER_POINTS.map((point) => (
            <li key={point} className="flex gap-2.5 text-sm leading-relaxed text-foreground/85">
              <HugeiconsIcon
                icon={CheckmarkCircle02Icon}
                strokeWidth={2}
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              {point}
            </li>
          ))}
        </ul>
      </div>

      <div className="min-w-0">
        <ManagerLoginForm />
      </div>
    </div>
  );
}
