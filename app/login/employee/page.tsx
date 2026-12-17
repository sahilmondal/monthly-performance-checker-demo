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

      <div className="mt-5 max-w-xl">
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Employee Portal
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Select your profile for instant access, or sign in with your work email and passcode.
        </p>
      </div>

      <div className="mt-7 min-w-0">
        <EmployeeLoginPicker />
      </div>
    </div>
  );
}
