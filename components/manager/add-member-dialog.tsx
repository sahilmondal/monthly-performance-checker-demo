"use client";

import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ChevronDownIcon, Loading03Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InlineError } from "@/components/shared/empty-state";
import {
  ApiError,
  DEPARTMENTS,
  initials,
  postJson,
  type EmployeeProfile,
} from "@/components/shared/api-client";

const CUSTOM_DEPT_VALUE = "__custom__";

function todayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

type FieldErrors = Partial<
  Record<"name" | "email" | "department" | "jobTitle" | "employeeCode" | "joinedAt", string>
>;

export function AddMemberDialog({
  open,
  onOpenChange,
  existingDepartments,
  nextSuggestedCode,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingDepartments: string[];
  nextSuggestedCode: string;
  onCreated: (employee: EmployeeProfile) => void;
}) {
  const departmentOptions = React.useMemo(() => {
    const seen = new Set<string>([...DEPARTMENTS]);
    for (const d of existingDepartments) {
      if (d && d !== "All") seen.add(d);
    }
    return Array.from(seen);
  }, [existingDepartments]);

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [deptChoice, setDeptChoice] = React.useState<string>(departmentOptions[0] ?? DEPARTMENTS[0]);
  const [customDept, setCustomDept] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [employeeCode, setEmployeeCode] = React.useState("");
  const [joinedAt, setJoinedAt] = React.useState(todayDateInput);

  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  const resetForm = React.useCallback(() => {
    setName("");
    setEmail("");
    setDeptChoice(departmentOptions[0] ?? DEPARTMENTS[0]);
    setCustomDept("");
    setJobTitle("");
    setEmployeeCode("");
    setJoinedAt(todayDateInput());
    setFieldErrors({});
    setFormError(null);
  }, [departmentOptions]);

  const handleOpenChange = (next: boolean) => {
    if (!next && !submitting) {
      resetForm();
    }
    onOpenChange(next);
  };

  const resolvedDepartment =
    deptChoice === CUSTOM_DEPT_VALUE ? customDept.trim() : deptChoice;

  const previewInitials = initials(name) || "TM";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: FieldErrors = {};

    if (name.trim().length < 2) {
      errs.name = "Enter the team member’s full name (at least 2 characters).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Enter a valid work email address.";
    }
    if (resolvedDepartment.length < 2) {
      errs.department = "Choose or enter a department.";
    }
    if (jobTitle.trim().length < 2) {
      errs.jobTitle = "Enter a job title.";
    }
    const trimmedCode = employeeCode.trim().toUpperCase();
    if (trimmedCode && !/^[A-Z0-9][A-Z0-9_-]{1,23}$/.test(trimmedCode)) {
      errs.employeeCode = "Use 2–24 letters, numbers, hyphens, or underscores.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    try {
      const res = await postJson<{ employee: EmployeeProfile }>("/api/employees", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        department: resolvedDepartment,
        jobTitle: jobTitle.trim(),
        ...(trimmedCode ? { employeeCode: trimmedCode } : {}),
        ...(joinedAt ? { joinedAt } : {}),
      });

      const created: EmployeeProfile = {
        ...res.employee,
        avatarInitials: res.employee.avatarInitials || previewInitials,
      };
      resetForm();
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiError && err.details && typeof err.details === "object") {
        const details = err.details as Record<string, string[] | undefined>;
        const nextFieldErrors: FieldErrors = {};
        for (const key of ["name", "email", "department", "jobTitle", "employeeCode", "joinedAt"] as const) {
          const msg = details[key]?.[0];
          if (msg) nextFieldErrors[key] = msg;
        }
        if (Object.keys(nextFieldErrors).length > 0) {
          setFieldErrors(nextFieldErrors);
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError(err instanceof Error ? err.message : "Could not add this team member.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border px-5 py-4">
          <div className="flex items-center gap-3 pr-6">
            <Avatar className="bg-primary/10">
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {previewInitials}
              </AvatarFallback>
            </Avatar>
            <div>
              <DialogTitle>Add team member</DialogTitle>
              <DialogDescription className="mt-1">
                Create an employee profile to include them in monthly check-ins.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid gap-4 px-5 py-4">
            {formError ? <InlineError message={formError} /> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="new-emp-name">Full name</Label>
                <Input
                  id="new-emp-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((f) => ({ ...f, name: undefined }));
                  }}
                  placeholder="Riya Sharma"
                  aria-invalid={Boolean(fieldErrors.name)}
                  autoFocus
                  disabled={submitting}
                />
                {fieldErrors.name ? (
                  <p className="text-xs text-destructive">{fieldErrors.name}</p>
                ) : null}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="new-emp-email">Work email</Label>
                <Input
                  id="new-emp-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined }));
                  }}
                  placeholder="riya.sharma@crystalgroup.in"
                  aria-invalid={Boolean(fieldErrors.email)}
                  disabled={submitting}
                />
                {fieldErrors.email ? (
                  <p className="text-xs text-destructive">{fieldErrors.email}</p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="new-emp-dept">Department</Label>
                <div className="relative">
                  <select
                    id="new-emp-dept"
                    value={deptChoice}
                    onChange={(e) => {
                      setDeptChoice(e.target.value);
                      if (fieldErrors.department) {
                        setFieldErrors((f) => ({ ...f, department: undefined }));
                      }
                    }}
                    disabled={submitting}
                    aria-invalid={Boolean(fieldErrors.department)}
                    className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent pr-8 pl-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
                  >
                    {departmentOptions.map((d) => (
                      <option key={d} value={d} className="bg-popover text-popover-foreground">
                        {d}
                      </option>
                    ))}
                    <option value={CUSTOM_DEPT_VALUE} className="bg-popover text-popover-foreground">
                      Other department…
                    </option>
                  </select>
                  <HugeiconsIcon
                    icon={ChevronDownIcon}
                    strokeWidth={2}
                    className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                </div>
                {deptChoice === CUSTOM_DEPT_VALUE ? (
                  <Input
                    value={customDept}
                    onChange={(e) => {
                      setCustomDept(e.target.value);
                      if (fieldErrors.department) {
                        setFieldErrors((f) => ({ ...f, department: undefined }));
                      }
                    }}
                    placeholder="Enter department name"
                    aria-label="Custom department name"
                    aria-invalid={Boolean(fieldErrors.department)}
                    disabled={submitting}
                  />
                ) : null}
                {fieldErrors.department ? (
                  <p className="text-xs text-destructive">{fieldErrors.department}</p>
                ) : null}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="new-emp-title">Job title</Label>
                <Input
                  id="new-emp-title"
                  value={jobTitle}
                  onChange={(e) => {
                    setJobTitle(e.target.value);
                    if (fieldErrors.jobTitle) {
                      setFieldErrors((f) => ({ ...f, jobTitle: undefined }));
                    }
                  }}
                  placeholder="Cold Chain Associate"
                  aria-invalid={Boolean(fieldErrors.jobTitle)}
                  disabled={submitting}
                />
                {fieldErrors.jobTitle ? (
                  <p className="text-xs text-destructive">{fieldErrors.jobTitle}</p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="new-emp-code">
                  Employee code
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="new-emp-code"
                  value={employeeCode}
                  onChange={(e) => {
                    setEmployeeCode(e.target.value.toUpperCase());
                    if (fieldErrors.employeeCode) {
                      setFieldErrors((f) => ({ ...f, employeeCode: undefined }));
                    }
                  }}
                  placeholder={`Auto (${nextSuggestedCode})`}
                  className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
                  aria-invalid={Boolean(fieldErrors.employeeCode)}
                  disabled={submitting}
                />
                {fieldErrors.employeeCode ? (
                  <p className="text-xs text-destructive">{fieldErrors.employeeCode}</p>
                ) : null}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="new-emp-joined">
                  Start date
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="new-emp-joined"
                  type="date"
                  value={joinedAt}
                  onChange={(e) => setJoinedAt(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <p className="rounded-lg border border-border/80 bg-muted/35 px-3 py-2 text-xs text-muted-foreground">
              New employees can sign in right away from the Employee portal or with passcode{" "}
              <code className="rounded bg-background px-1 py-0.5 font-mono text-[0.7rem] text-foreground">
                crystal2026
              </code>
              .
            </p>
          </div>

          <DialogFooter className="mx-0 mb-0 rounded-b-xl px-5 py-3.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
              ) : null}
              {submitting ? "Adding member…" : "Add team member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
