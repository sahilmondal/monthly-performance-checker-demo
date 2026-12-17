"use client";

import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  ChevronDownIcon,
  Loading03Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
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

const QUICK_PICKS: Array<{ name: string; note: string; dotClass: string }> = [
  { name: "Arjun Mehta", note: "Top performer", dotClass: "bg-score-exceptional" },
  { name: "Kavya Nair", note: "Rising trend", dotClass: "bg-score-strong" },
  { name: "Rohan Kulkarni", note: "Needs attention", dotClass: "bg-score-watch" },
];

function quickPickMeta(user: DemoUser) {
  return QUICK_PICKS.find((r) => r.name.toLowerCase() === user.name.toLowerCase()) ?? null;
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
        if (!cancelled) {
          setUsers(employees.length ? employees : all.filter((u) => u.role !== "manager"));
        }
      } catch (e) {
        if (!cancelled) {
          setLoadError(
            e instanceof Error
              ? e.message
              : "Could not load the employee list. Use email sign-in instead.",
          );
        }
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
    return Array.from(present).sort((a, b) => a.localeCompare(b));
  }, [users]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (dept !== "All" && u.department !== dept) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        (u.employeeCode ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, search, dept]);

  const recommended = React.useMemo(() => {
    const picked = QUICK_PICKS.map((r) =>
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
      setError(
        e instanceof Error ? e.message : "Email or passcode did not match an employee account.",
      );
      setFormBusy(false);
    }
  };

  const personCard = (user: DemoUser, opts?: { highlight?: boolean }) => {
    const meta = opts?.highlight ? quickPickMeta(user) : null;
    const busy = signingId === user.id;
    return (
      <button
        key={user.id}
        type="button"
        onClick={() => signInAs(user)}
        disabled={signingId !== null}
        className={cn(
          "group flex w-full items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-left transition-colors",
          "hover:border-primary/40 hover:bg-muted/35 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          busy && "border-primary/45 bg-primary/5",
        )}
      >
        <Avatar className="bg-primary/10">
          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
            {user.avatarInitials}
          </AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium text-foreground">{user.name}</span>
            {meta ? (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[0.7rem] text-muted-foreground">
                <span className={cn("size-1.5 rounded-full", meta.dotClass)} aria-hidden />
                {meta.note}
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
            {user.jobTitle} · {user.department}
          </span>
        </span>
        {busy ? (
          <HugeiconsIcon
            icon={Loading03Icon}
            strokeWidth={2}
            className="size-4 shrink-0 animate-spin text-primary"
          />
        ) : null}
      </button>
    );
  };

  return (
    <Tabs defaultValue="quick" className="w-full">
      <TabsList aria-label="Employee sign-in method" className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto">
        <TabsTrigger value="quick">Quick sign-in</TabsTrigger>
        <TabsTrigger value="email">Email &amp; passcode</TabsTrigger>
      </TabsList>

      <TabsContent value="quick" className="mt-6 grid gap-6">
        {error ? <InlineError message={error} /> : null}

        {recommended.length > 0 ? (
          <div className="grid gap-2.5">
            <p className="text-xs font-medium text-muted-foreground">Suggested profiles</p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {recommended.map((u) => personCard(u, { highlight: true }))}
            </div>
          </div>
        ) : null}

        <div className="grid gap-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <HugeiconsIcon
                icon={Search01Icon}
                strokeWidth={2}
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, role, or department…"
                aria-label="Search employees"
                className="h-9 bg-background pr-8 pl-9"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-3.5" />
                </button>
              ) : null}
            </div>

            <div className="relative w-full sm:w-56">
              <select
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                aria-label="Filter by department"
                className="h-9 w-full appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="All">All departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <HugeiconsIcon
                icon={ChevronDownIcon}
                strokeWidth={2}
                className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
            </div>
          </div>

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
              title="No employees match that filter"
              description="Try another search term or reset the department filter."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setDept("All");
                  }}
                >
                  Reset filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {filtered.map((u) => personCard(u))}
              </div>
              <p className="font-mono text-xs tabular-nums text-muted-foreground">
                Showing {filtered.length} of {users.length} team members
              </p>
            </>
          )}
        </div>
      </TabsContent>

      <TabsContent value="email" className="mt-6">
        <form
          onSubmit={signInForm}
          className="mx-auto grid max-w-md gap-4 rounded-xl border border-border bg-card p-5 sm:p-6"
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
              Demo passcode:{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.72rem] text-foreground">
                crystal2026
              </code>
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
