import type { Metadata } from "next";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { EmployeeLoginPicker } from "@/components/auth/employee-login-picker";

export const metadata: Metadata = { title: "Employee sign-in" };

export default function EmployeeLoginPage() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" />
        All sign-in options
      </Link>
      <div className="mt-6 max-w-2xl">
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Employee Portal
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Pick your name to continue as that team member — no password needed for the demo — or
          sign in with your work email. You will see your monthly scores, manager feedback, and
          growth brief.
        </p>
      </div>
      <div className="mt-8 min-w-0">
        <EmployeeLoginPicker />
      </div>
    </div>
  );
}
