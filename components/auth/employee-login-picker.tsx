"use client";

import * as React from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Loading03Icon,
  Search01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import { CRYSTAL_SPRING } from "@/components/motion/primitives";
import {
  DEPARTMENTS,
  fetchJson,
  loginRedirect,
  normalizeDemoUsers,
  postJson,
  type DemoUser,
  type LoginResult,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

const RECOMMENDED: Array<{ name: string; note: string; dotClass: string }> = [
  { name: "Arjun Mehta", note: "Steady top performer", dotClass: "bg-score-exceptional" },
  { name: "Kavya Nair", note: "Rising trajectory", dotClass: "bg-score-strong" },
  { name: "Rohan Kulkarni", note: "Attendance dip", dotClass: "bg-score-watch" },
];

function recommendedMeta(user: DemoUser) {
  return RECOMMENDED.find((r) => r.name.toLowerCase() === user.name.toLowerCase()) ?? null;
}

export function EmployeeLoginPicker() {
  const [users, setUsers] = React.useState<DemoUser[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState<string>("All");
  const [signingId, setSigningId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [email, setEmail] = React.useState("");
  const [passcode, setPasscode] = React.useState("");
  const [formBusy, setFormBusy] = React.useState(false);

  React.useEffect(() => {
    return () => {
      setSigningId(null);
      setFormBusy(false);
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchJson<unknown>("/api/auth/demo-users");
        const all = normalizeDemoUsers(data);
        const employees = all.filter((u) => u.role === "employee");
        if (!cancelled) setUsers(employees.length ? employees : all.filter((u) => u.role !== "manager"));
      } catch (e) {
        if (!cancelled)
          setLoadError(
            e instanceof Error ? e.message : "Could not load the employee list. Try the email form instead.",
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const departments = React.useMemo(() => {
    const present = new Set<string>([...DEPARTMENTS]);
    users.forEach((u) => u.department && present.add(u.department));
    return ["All", ...Array.from(present)];
  }, [users]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (dept !== "All" && u.department !== dept) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        (u.employeeCode ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, search, dept]);

  const recommended = React.useMemo(() => {
    const picked = RECOMMENDED.map((r) =>
      users.find((u) => u.name.toLowerCase() === r.name.toLowerCase()),
    ).filter((u): u is DemoUser => Boolean(u));
    return picked.length ? picked : users.slice(0, 3);
  }, [users]);

  const signInAs = async (user: DemoUser) => {
    setSigningId(user.id);
    setError(null);
    try {
      const result = await postJson<LoginResult>("/api/auth/login", {
        mode: "persona",
        userId: user.id,
        expectedRole: "employee",
      });
      window.location.assign(loginRedirect(result, "employee"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in as this employee.");
      setSigningId(null);
    }
  };

  const signInForm = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormBusy(true);
    setError(null);
    try {
      const result = await postJson<LoginResult>("/api/auth/login", {
        mode: "credentials",
        email: email.trim(),
        passcode,
        expectedRole: "employee",
      });
      window.location.assign(loginRedirect(result, "employee"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Email or passcode did not match an employee account.");
      setFormBusy(false);
    }
  };

  const personCard = (user: DemoUser, opts?: { recommended?: boolean }) => {
    const meta = recommendedMeta(user);
    const busy = signingId === user.id;
    return (
      <motion.button
        key={user.id}
        type="button"
        whileHover={{ y: -1.5 }}
        whileTap={{ scale: 0.99 }}
        transition={CRYSTAL_SPRING}
        onClick={() => signInAs(user)}
        disabled={signingId !== null}
        className={cn(
          "group flex w-full items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-left transition-colors",
          "hover:border-primary/45 hover:bg-accent/55 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          busy && "border-primary/45 bg-primary/5",
        )}
      >
        <Avatar className="bg-primary/10">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">
            {user.avatarInitials}
          </AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-medium text-foreground">{user.name}</span>
            {opts?.recommended && meta ? (
              <Badge variant="secondary" className="h-4.5 gap-1 px-1.5 text-[0.65rem]">
                <span className={cn("size-1.5 rounded-full", meta.dotClass)} aria-hidden />
                {meta.note}
              </Badge>
            ) : null}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {user.jobTitle} · {user.department}
          </span>
          {user.employeeCode ? (
            <span className="mt-0.5 block font-mono text-[0.68rem] tabular-nums text-muted-foreground">
              {user.employeeCode}
            </span>
          ) : null}
        </span>
        {busy ? (
          <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 shrink-0 animate-spin text-primary" />
        ) : (
          <span className="shrink-0 text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
            Continue
          </span>
        )}
      </motion.button>
    );
  };

  return (
    <Tabs defaultValue="quick" className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList aria-label="Employee sign-in method">
          <TabsTrigger value="quick">Quick sign-in (testing)</TabsTrigger>
          <TabsTrigger value="email">Email &amp; passcode</TabsTrigger>
        </TabsList>
        <span className="text-xs text-muted-foreground">
          1-click personas added for fast evaluator testing
        </span>
      </div>

      <TabsContent value="quick" className="mt-5">
        {error ? <InlineError message={error} className="mb-4" /> : null}

        {recommended.length > 0 ? (
          <div className="mb-6">
            <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-4 text-primary" />
              Recommended for a first look
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Three contrasting check-in arcs: steady top performer, rising trajectory, and an attendance dip.
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {recommended.map((u) => personCard(u, { recommended: true }))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <HugeiconsIcon
              icon={Search01Icon}
              strokeWidth={2}
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, department, or code…"
              aria-label="Search employees"
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by department">
            {departments.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDept(d)}
                aria-pressed={dept === d}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  dept === d
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="grid gap-2.5 sm:grid-cols-2" aria-label="Loading employees">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : loadError ? (
            <InlineError message={loadError} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No employees match that search"
              description="Try a different name or department, or switch to the email & passcode tab."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setDept("All");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <p className="mb-2.5 font-mono text-xs tabular-nums text-muted-foreground">
                {filtered.length} of {users.length} employees — select a person to continue as them
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {filtered.map((u) => personCard(u))}
              </div>
            </>
          )}
        </div>
      </TabsContent>

      <TabsContent value="email" className="mt-5">
        <form
          onSubmit={signInForm}
          className="mx-auto grid max-w-md gap-4 rounded-xl border border-border bg-card p-5"
        >
          {error ? <InlineError message={error} /> : null}
          <div className="grid gap-1.5">
            <Label htmlFor="emp-email">Work email</Label>
            <Input
              id="emp-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="arjun.mehta@crystalgroup.in"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="emp-passcode">Passcode</Label>
            <Input
              id="emp-passcode"
              type="password"
              autoComplete="current-password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              required
              placeholder="crystal2026"
            />
            <p className="text-xs text-muted-foreground">
              Demo passcode for all seeded accounts:{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.72rem]">crystal2026</code>
            </p>
          </div>
          <Button type="submit" size="lg" disabled={formBusy} className="w-full">
            {formBusy ? (
              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
            ) : null}
            Sign in to My Performance
          </Button>
        </form>
      </TabsContent>
    </Tabs>
  );
}
