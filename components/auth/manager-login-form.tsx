"use client";

import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { InlineError } from "@/components/shared/empty-state";
import {
  fetchJson,
  loginRedirect,
  normalizeDemoUsers,
  postJson,
  type DemoUser,
  type LoginResult,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

export function ManagerLoginForm() {
  const [manager, setManager] = React.useState<DemoUser | null>(null);
  const [loadingDemo, setLoadingDemo] = React.useState(true);
  const [email, setEmail] = React.useState("priya.sharma@crystalgroup.in");
  const [passcode, setPasscode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<"demo" | "form" | null>(null);

  React.useEffect(() => {
    return () => {
      setBusy(null);
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchJson<unknown>("/api/auth/demo-users");
        const users = normalizeDemoUsers(data);
        const found =
          users.find((u) => u.role === "manager") ??
          users.find((u) => u.email.toLowerCase().includes("priya")) ??
          null;
        if (!cancelled) setManager(found);
        if (!cancelled && found) setEmail((e) => (e ? e : found.email));
      } catch {
        if (!cancelled) setManager(null);
      } finally {
        if (!cancelled) setLoadingDemo(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const finish = (result: LoginResult | null) => {
    window.location.assign(loginRedirect(result, "manager"));
  };

  const signInDemo = async () => {
    if (!manager) return;
    setBusy("demo");
    setError(null);
    try {
      const result = await postJson<LoginResult>("/api/auth/login", {
        mode: "persona",
        userId: manager.id,
        expectedRole: "manager",
      });
      finish(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in. Please try again.");
      setBusy(null);
    }
  };

  const signInForm = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy("form");
    setError(null);
    try {
      const result = await postJson<LoginResult>("/api/auth/login", {
        mode: "credentials",
        email: email.trim(),
        passcode,
        expectedRole: "manager",
      });
      finish(result);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Email or passcode did not match a manager account.",
      );
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-primary/20 bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-foreground">Quick sign-in (for testing)</p>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[0.68rem] font-medium text-primary">
            1-click demo
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Added for quick evaluator testing — enter the manager workspace immediately as Priya Sharma.
        </p>
        {loadingDemo ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
            Loading demo manager…
          </div>
        ) : manager ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
            <Avatar size="lg" className="bg-primary/10">
              <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                {manager.avatarInitials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium">{manager.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {manager.jobTitle} · {manager.department}
              </p>
            </div>
            <Button onClick={signInDemo} disabled={busy !== null} className="w-full sm:w-auto">
              {busy === "demo" ? (
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
              ) : null}
              Sign in as Priya
            </Button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Demo manager could not be loaded — use the email form below.
          </p>
        )}
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Separator className="flex-1" />
        <span>or sign in with email</span>
        <Separator className="flex-1" />
      </div>

      <form onSubmit={signInForm} className="grid gap-4 rounded-xl border border-border bg-card p-5">
        {error ? <InlineError message={error} /> : null}
        <div className="grid gap-1.5">
          <Label htmlFor="manager-email">Work email</Label>
          <Input
            id="manager-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="priya.sharma@crystalgroup.in"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="manager-passcode">Passcode</Label>
          <Input
            id="manager-passcode"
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
        <Button type="submit" size="lg" disabled={busy !== null} className={cn("w-full")}>
          {busy === "form" ? (
            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
          ) : null}
          Sign in to Review Studio
        </Button>
      </form>
    </div>
  );
}
