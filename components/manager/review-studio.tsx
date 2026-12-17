"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  ChevronDownIcon,
  Loading03Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BAND_LABELS, ScoreBadge, bandDotClass, scoreBand } from "@/components/shared/score-badge";
import { ScoreDimensionBars } from "@/components/shared/score-dimension-bars";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import { ScoreSelector } from "@/components/manager/score-selector";
import { AiCopilotPanel, type Scores } from "@/components/manager/ai-copilot-panel";
import { CRYSTAL_EASE, CRYSTAL_SPRING } from "@/components/motion/primitives";
import {
  avg,
  currentMonth,
  fetchJson,
  fmtScore,
  monthLabel,
  monthOptions,
  normalizeEmployeeDetail,
  normalizeEmployeesList,
  normalizeReview,
  postJson,
  type EmployeeListItem,
  type EmployeesListData,
  type ReviewDTO,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "pending" | "reviewed";

const DEFAULT_SCORES: Scores = { outputQuality: 3, attendance: 3, teamwork: 3 };

function scoresFromReview(r: ReviewDTO | null): Scores {
  if (!r) return DEFAULT_SCORES;
  return { outputQuality: r.outputQuality, attendance: r.attendance, teamwork: r.teamwork };
}

function CompactDelta({
  delta,
  label,
}: {
  delta: number | null | undefined;
  label?: string;
}) {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) {
    return <span className="font-mono text-xs text-muted-foreground">—</span>;
  }
  const rounded = Math.round(delta * 100) / 100;
  if (rounded === 0) {
    return (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        0.00{label ? ` ${label}` : ""}
      </span>
    );
  }
  const up = rounded > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-mono text-xs font-medium tabular-nums",
        up ? "text-score-exceptional" : "text-score-critical",
      )}
    >
      <HugeiconsIcon
        icon={up ? ArrowUp01Icon : ArrowDown01Icon}
        strokeWidth={2}
        className="size-3"
      />
      <span>
        {up ? "+" : ""}
        {rounded.toFixed(2)}
      </span>
      {label ? <span className="ml-0.5 font-sans font-normal text-muted-foreground">{label}</span> : null}
    </span>
  );
}

function ComposerLoadingSkeleton({
  month,
  targetingEmployee,
}: {
  month: string;
  targetingEmployee: boolean;
}) {
  return (
    <div className="grid gap-5 p-5" aria-label="Loading employee review workspace">
      <div
        role="status"
        className={cn(
          "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm",
          targetingEmployee
            ? "border-primary/25 bg-primary/5 text-foreground"
            : "border-border bg-muted/35 text-muted-foreground",
        )}
      >
        <HugeiconsIcon
          icon={Loading03Icon}
          strokeWidth={2}
          className="size-4 shrink-0 animate-spin text-primary"
        />
        <div className="min-w-0">
          <p className="font-medium text-foreground">
            {targetingEmployee
              ? `Opening selected employee for ${monthLabel(month)}…`
              : `Loading Review Studio for ${monthLabel(month)}…`}
          </p>
          <p className="text-xs text-muted-foreground">
            {targetingEmployee
              ? "Preparing profile details, dimension scores, and review history."
              : "Fetching team roster and monthly review progress."}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="size-10 animate-pulse rounded-full bg-muted" />
          <div className="grid gap-1.5">
            <div className="h-4 w-40 animate-pulse rounded bg-muted" />
            <div className="h-3 w-56 animate-pulse rounded bg-muted" />
          </div>
        </div>
        <div className="h-6 w-28 animate-pulse rounded-full bg-muted" />
      </div>

      <div className="grid gap-3 rounded-xl border border-border bg-muted/20 p-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="grid gap-2">
            <div className="h-3.5 w-32 animate-pulse rounded bg-muted" />
            <div className="h-10 animate-pulse rounded-lg bg-muted" />
          </div>
        ))}
      </div>

      <div className="grid gap-2">
        <div className="h-4 w-36 animate-pulse rounded bg-muted" />
        <div className="h-32 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}

export function ReviewStudio({
  initialMonth,
  initialEmployeeId,
}: {
  initialMonth: string;
  initialEmployeeId?: string;
}) {
  const [month, setMonth] = React.useState(initialMonth || currentMonth());
  const [data, setData] = React.useState<EmployeesListData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [targetNotice, setTargetNotice] = React.useState<string | null>(null);

  const [selectedId, setSelectedId] = React.useState<string | null>(initialEmployeeId ?? null);
  const [scores, setScores] = React.useState<Scores>(DEFAULT_SCORES);
  const [comment, setComment] = React.useState("");
  const [roughNotes, setRoughNotes] = React.useState("");
  const [aiAssisted, setAiAssisted] = React.useState(false);
  const [tab, setTab] = React.useState("write");

  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<StatusFilter>("all");

  const [history, setHistory] = React.useState<ReviewDTO[]>([]);
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [historyError, setHistoryError] = React.useState<string | null>(null);

  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const rosterItemRefs = React.useRef(new Map<string, HTMLButtonElement>());
  const composerRef = React.useRef<HTMLElement | null>(null);

  const employees = React.useMemo(() => data?.employees ?? [], [data]);
  const selected: EmployeeListItem | null = React.useMemo(
    () => employees.find((e) => e.id === selectedId) ?? null,
    [employees, selectedId],
  );

  const syncComposer = React.useCallback((emp: EmployeeListItem | null) => {
    setScores(scoresFromReview(emp?.currentReview ?? null));
    setComment(emp?.currentReview?.comment ?? "");
    setRoughNotes("");
    setAiAssisted(Boolean(emp?.currentReview?.aiAssisted));
    setSaveError(null);
    setNotice(null);
  }, []);

  const loadHistory = React.useCallback(async (id: string) => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const raw = await fetchJson<unknown>(`/api/employees/${id}`);
      const detail = normalizeEmployeeDetail(raw);
      setHistory(detail.reviews);
    } catch (e) {
      setHistoryError(e instanceof Error ? e.message : "Could not load review history.");
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const scrollRosterTo = React.useCallback((id: string | undefined) => {
    if (!id) return;
    requestAnimationFrame(() => {
      rosterItemRefs.current.get(id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }, []);

  const loadRoster = React.useCallback(
    async (m: string, preferredId?: string | null) => {
      setLoading(true);
      setLoadError(null);
      setTargetNotice(null);
      try {
        const raw = await fetchJson<unknown>(`/api/employees?month=${encodeURIComponent(m)}`);
        const list = normalizeEmployeesList(raw);
        setData(list);
        const wanted =
          preferredId ??
          (selectedId && list.employees.some((e) => e.id === selectedId) ? selectedId : null) ??
          initialEmployeeId ??
          null;
        const matched = wanted ? list.employees.find((e) => e.id === wanted) ?? null : null;
        if (preferredId && !matched && list.employees.length > 0) {
          setTargetNotice("Requested employee was not found — showing the next team member.");
        }
        const next =
          matched ??
          list.employees.find((e) => !e.currentReview) ??
          list.employees[0] ??
          null;
        setSelectedId(next?.id ?? null);
        syncComposer(next);
        if (next) {
          void loadHistory(next.id);
          if (matched) scrollRosterTo(next.id);
        }
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Could not load the team roster.");
      } finally {
        setLoading(false);
      }
    },
    [selectedId, initialEmployeeId, syncComposer, loadHistory, scrollRosterTo],
  );

  // Initial mount: fetch inside the effect so state updates after data arrives.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await fetchJson<unknown>(`/api/employees?month=${encodeURIComponent(month)}`);
        if (cancelled) return;
        const list = normalizeEmployeesList(raw);
        setData(list);
        const wanted = initialEmployeeId ?? null;
        const matched = wanted ? list.employees.find((e) => e.id === wanted) ?? null : null;
        if (wanted && !matched && list.employees.length > 0) {
          setTargetNotice("Requested employee was not found — showing the next team member.");
        }
        const next =
          matched ??
          list.employees.find((e) => !e.currentReview) ??
          list.employees[0] ??
          null;
        setSelectedId(next?.id ?? null);
        syncComposer(next);
        if (next) {
          void loadHistory(next.id);
          if (matched) scrollRosterTo(next.id);
        }
      } catch (e) {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : "Could not load the team roster.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Initial mount only; subsequent month changes go through changeMonth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeMonth = (m: string) => {
    setMonth(m);
    const url = new URL(window.location.href);
    url.searchParams.set("month", m);
    window.history.replaceState(null, "", url.toString());
    void loadRoster(m);
  };

  const selectEmployee = (emp: EmployeeListItem) => {
    setTargetNotice(null);
    setSelectedId(emp.id);
    syncComposer(emp);
    setTab("write");
    void loadHistory(emp.id);
    const url = new URL(window.location.href);
    url.searchParams.set("employeeId", emp.id);
    url.searchParams.set("month", month);
    window.history.replaceState(null, "", url.toString());
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      requestAnimationFrame(() => {
        composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (status === "pending" && e.currentReview) return false;
      if (status === "reviewed" && !e.currentReview) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.jobTitle.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q)
      );
    });
  }, [employees, search, status]);

  const summary = data?.summary;
  const reviewedCount = summary?.reviewedCount ?? employees.filter((e) => e.currentReview).length;
  const total = summary?.totalEmployees ?? employees.length;
  const pendingCount = Math.max(0, total - reviewedCount);
  const teamAvg =
    summary?.teamAverage ??
    avg(employees.map((e) => e.currentReview?.overallScore).filter((v): v is number => v != null));
  const prevAvg = avg(
    employees.map((e) => e.previousOverallScore).filter((v): v is number => v != null),
  );
  const teamDelta = teamAvg !== null && prevAvg !== null ? teamAvg - prevAvg : null;
  const flagged = employees.filter(
    (e) => (e.currentReview?.overallScore ?? 10) < 3.2 || (e.delta !== null && e.delta <= -0.5),
  ).length;

  const completionPct = total > 0 ? Math.round((reviewedCount / total) * 100) : 0;
  const liveOverall = (scores.outputQuality + scores.attendance + scores.teamwork) / 3;
  const isEditing = Boolean(selected?.currentReview);
  const commentTooShort = comment.trim().length < 10;

  const nextPendingEmployee = React.useMemo(
    () => employees.find((e) => !e.currentReview && e.id !== selectedId) ?? employees.find((e) => !e.currentReview) ?? null,
    [employees, selectedId],
  );

  const selectedFilteredIndex = filtered.findIndex((e) => e.id === selectedId);
  const prevInList = selectedFilteredIndex > 0 ? filtered[selectedFilteredIndex - 1] : null;
  const nextInList =
    selectedFilteredIndex >= 0 && selectedFilteredIndex < filtered.length - 1
      ? filtered[selectedFilteredIndex + 1]
      : null;

  const saveReview = async () => {
    if (!selected) return;
    if (commentTooShort) {
      setSaveError(
        "Add at least 10 characters of specific feedback before saving — this is what the employee will read.",
      );
      return;
    }
    setSaving(true);
    setSaveError(null);
    setNotice(null);
    try {
      const result = await postJson<{ review?: unknown; isUpdate?: boolean }>("/api/reviews", {
        employeeId: selected.id,
        reviewMonth: month,
        outputQuality: scores.outputQuality,
        attendance: scores.attendance,
        teamwork: scores.teamwork,
        comment: comment.trim(),
        aiAssisted,
      });
      const saved = normalizeReview(result?.review);
      setNotice(
        `Saved ${monthLabel(month)} review for ${selected.name}${result?.isUpdate ? " (updated)" : ""}.`,
      );
      if (saved) {
        setData((prev) => {
          if (!prev) return prev;
          const nextEmployees = prev.employees.map((e) =>
            e.id === selected.id
              ? {
                  ...e,
                  currentReview: saved,
                  delta:
                    e.previousOverallScore !== null
                      ? saved.overallScore - e.previousOverallScore
                      : e.delta,
                }
              : e,
          );
          const reviewed = nextEmployees.filter((e) => e.currentReview).length;
          return {
            ...prev,
            employees: nextEmployees,
            summary: {
              ...prev.summary,
              reviewedCount: reviewed,
              pendingCount: Math.max(0, nextEmployees.length - reviewed),
              teamAverage:
                avg(
                  nextEmployees
                    .map((e) => e.currentReview?.overallScore)
                    .filter((v): v is number => v != null),
                ) ?? prev.summary.teamAverage,
            },
          };
        });
        setHistory((h) => {
          const without = h.filter((r) => r.reviewMonth !== month);
          return [saved, ...without].sort((a, b) => b.reviewMonth.localeCompare(a.reviewMonth));
        });
      } else {
        void loadRoster(month, selected.id);
      }
    } catch (e) {
      setSaveError(
        e instanceof Error ? e.message : "Could not save this review. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const months = React.useMemo(() => monthOptions(8), []);
  const teamBand = scoreBand(teamAvg);

  return (
    <div className="grid gap-6">
      {/* Page heading + controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Review Studio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Score Output Quality, Attendance, and Teamwork for {monthLabel(month)}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <select
              id="review-month"
              value={month}
              onChange={(e) => changeMonth(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm font-medium outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-label="Review month"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
            <HugeiconsIcon
              icon={ChevronDownIcon}
              strokeWidth={2}
              className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
          </div>

          {!loading && nextPendingEmployee ? (
            <Button
              variant="outline"
              size="lg"
              className="h-9 px-3.5"
              onClick={() => {
                selectEmployee(nextPendingEmployee);
                scrollRosterTo(nextPendingEmployee.id);
              }}
            >
              Jump to pending ({pendingCount})
            </Button>
          ) : null}
        </div>
      </div>

      {/* Quiet hairline summary strip */}
      <section
        aria-label="Review progress summary"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => setStatus((cur) => (cur === "reviewed" ? "all" : "reviewed"))}
          aria-pressed={status === "reviewed"}
          className={cn(
            "bg-card px-4 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
            status === "reviewed" && "bg-primary/[0.04]",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Reviewed</p>
            <span className="font-mono text-[0.7rem] tabular-nums text-primary">
              {loading && !data ? "—" : `${completionPct}%`}
            </span>
          </div>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading && !data ? "—" : reviewedCount}
            <span className="ml-1 text-sm font-normal text-muted-foreground">
              / {loading && !data ? "—" : total}
            </span>
          </p>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={false}
              animate={{ width: `${completionPct}%` }}
              transition={CRYSTAL_SPRING}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatus((cur) => (cur === "pending" ? "all" : "pending"))}
          aria-pressed={status === "pending"}
          className={cn(
            "bg-card px-4 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
            status === "pending" && "bg-primary/[0.04]",
          )}
        >
          <p className="text-xs text-muted-foreground">Pending</p>
          <p className="mt-1 flex items-center gap-2 font-heading text-xl font-semibold tabular-nums text-foreground">
            <span>{loading && !data ? "—" : pendingCount}</span>
            {!loading && pendingCount > 0 ? (
              <span className="size-2 rounded-full bg-score-watch" aria-hidden />
            ) : null}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {loading && !data
              ? "Loading…"
              : pendingCount === 0
                ? "All check-ins saved"
                : "Remaining this month"}
          </p>
        </button>

        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Team average</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading && !data ? "—" : fmtScore(teamAvg)}
            {teamAvg !== null ? (
              <span className="ml-1 text-sm font-normal text-muted-foreground">/ 5</span>
            ) : null}
          </p>
          <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            {teamBand !== "none" ? (
              <span className="inline-flex items-center gap-1.5">
                <span className={cn("size-1.5 rounded-full", bandDotClass(teamBand))} aria-hidden />
                {BAND_LABELS[teamBand]}
              </span>
            ) : (
              <span>No scores yet</span>
            )}
            {teamDelta !== null ? (
              <>
                <span className="text-border">|</span>
                <CompactDelta delta={teamDelta} />
              </>
            ) : null}
          </p>
        </div>

        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Flagged for follow-up</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading && !data ? "—" : flagged}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Score below 3.2 or drop 0.5+</p>
        </div>
      </section>

      {loadError ? <InlineError message={`Could not load the roster: ${loadError}`} /> : null}
      {targetNotice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-score-watch/35 bg-score-watch/10 px-4 py-2.5 text-sm text-foreground"
        >
          <span>{targetNotice}</span>
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setTargetNotice(null)}
            aria-label="Dismiss notice"
          >
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
          </Button>
        </div>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[330px_1fr]">
        {/* Left roster */}
        <section aria-label="Employee roster" className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid gap-2.5 border-b border-border p-3.5">
            <div className="relative">
              <HugeiconsIcon
                icon={Search01Icon}
                strokeWidth={2}
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roster…"
                aria-label="Search roster"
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

            <div
              className="grid grid-cols-3 rounded-lg border border-border bg-muted/45 p-0.5"
              role="group"
              aria-label="Filter by review status"
            >
              {(
                [
                  ["all", "All", total],
                  ["pending", "Pending", pendingCount],
                  ["reviewed", "Reviewed", reviewedCount],
                ] as Array<[StatusFilter, string, number]>
              ).map(([key, label, count]) => {
                const active = status === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatus(key)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex h-7.5 items-center justify-center gap-1 rounded-md px-2 text-xs font-medium transition-colors",
                      active
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{label}</span>
                    <span className="font-mono text-[0.68rem] tabular-nums text-muted-foreground">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-2 xl:max-h-[36rem]">
            {loading ? (
              <div className="grid gap-1.5 p-1" aria-label="Loading roster">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div key={i} className="h-13 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                No team members match this filter.
              </p>
            ) : (
              <ul className="grid gap-0.5">
                {filtered.map((emp) => {
                  const isSelected = emp.id === selectedId;
                  return (
                    <li key={emp.id} className="relative">
                      <button
                        ref={(el) => {
                          if (el) rosterItemRefs.current.set(emp.id, el);
                          else rosterItemRefs.current.delete(emp.id);
                        }}
                        type="button"
                        onClick={() => selectEmployee(emp)}
                        aria-current={isSelected ? "true" : undefined}
                        className={cn(
                          "relative flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors",
                          isSelected
                            ? "border-primary/35 bg-primary/[0.06]"
                            : "border-transparent hover:bg-muted/50",
                        )}
                      >
                        {isSelected ? (
                          <motion.span
                            layoutId="roster-active-indicator"
                            transition={CRYSTAL_SPRING}
                            aria-hidden
                            className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-primary"
                          />
                        ) : null}
                        <Avatar size="sm" className="bg-primary/10">
                          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                            {emp.avatarInitials}
                          </AvatarFallback>
                        </Avatar>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {emp.name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {emp.department}
                          </span>
                        </span>
                        {emp.currentReview ? (
                          <ScoreBadge score={emp.currentReview.overallScore} digits={1} />
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="size-1.5 rounded-full bg-score-watch" aria-hidden />
                            Pending
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Right composer */}
        <section
          ref={composerRef}
          aria-label="Review composer"
          className="min-w-0 scroll-mt-18 rounded-xl border border-border bg-card"
        >
          {loading ? (
            <ComposerLoadingSkeleton
              month={month}
              targetingEmployee={Boolean(initialEmployeeId)}
            />
          ) : !selected ? (
            <div className="p-6">
              <EmptyState
                title="Select an employee to score"
                description="Choose someone from the roster on the left to write their monthly check-in."
                action={
                  loadError ? (
                    <Button variant="outline" size="sm" onClick={() => void loadRoster(month)}>
                      Retry
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: CRYSTAL_EASE }}
              >
                {/* Composer header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-4">
                  <div className="flex items-center gap-3">
                    <Avatar size="lg" className="bg-primary/10">
                      <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                        {selected.avatarInitials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 leading-tight">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-lg font-semibold text-foreground">
                          {selected.name}
                        </h2>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[0.68rem] font-medium",
                            isEditing
                              ? "border-primary/25 bg-primary/8 text-primary"
                              : "border-border bg-muted text-muted-foreground",
                          )}
                        >
                          {isEditing ? "Editing review" : "New check-in"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {selected.jobTitle}, {selected.department}
                      </p>
                      <p className="mt-0.5 font-mono text-[0.68rem] tabular-nums text-muted-foreground">
                        {selected.employeeCode} · {selected.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-[0.7rem] text-muted-foreground">Previous month</p>
                      {selected.previousOverallScore !== null ? (
                        <div className="mt-0.5 flex items-center justify-end gap-2">
                          <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                            {fmtScore(selected.previousOverallScore)} / 5
                          </span>
                          <CompactDelta delta={selected.delta} />
                        </div>
                      ) : (
                        <p className="mt-0.5 text-xs text-muted-foreground">No prior check-in</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 border-l border-border pl-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={!prevInList}
                        onClick={() => prevInList && selectEmployee(prevInList)}
                        aria-label="Previous team member"
                        title={prevInList ? `Previous: ${prevInList.name}` : undefined}
                      >
                        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={!nextInList}
                        onClick={() => nextInList && selectEmployee(nextInList)}
                        aria-label="Next team member"
                        title={nextInList ? `Next: ${nextInList.name}` : undefined}
                      >
                        <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} />
                      </Button>
                    </div>
                  </div>
                </div>

                <Tabs value={tab} onValueChange={setTab} className="px-5 py-4">
                  <TabsList variant="line" aria-label="Composer tabs">
                    <TabsTrigger value="write">Write review</TabsTrigger>
                    <TabsTrigger value="history" className="gap-1.5">
                      <span>
                        Recent history{history.length ? ` (${history.length})` : ""}
                      </span>
                      {historyLoading ? (
                        <HugeiconsIcon
                          icon={Loading03Icon}
                          strokeWidth={2}
                          className="size-3.5 animate-spin text-muted-foreground"
                        />
                      ) : null}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="write" className="mt-4">
                    <div className="grid gap-5">
                      {/* Dimension scores card */}
                      <div className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4">
                        <ScoreSelector
                          label="Output Quality"
                          value={scores.outputQuality}
                          onChange={(v) => setScores((s) => ({ ...s, outputQuality: v }))}
                          chartVar="var(--chart-1)"
                          disabled={saving}
                        />
                        <ScoreSelector
                          label="Attendance"
                          value={scores.attendance}
                          onChange={(v) => setScores((s) => ({ ...s, attendance: v }))}
                          chartVar="var(--chart-2)"
                          disabled={saving}
                        />
                        <ScoreSelector
                          label="Teamwork"
                          value={scores.teamwork}
                          onChange={(v) => setScores((s) => ({ ...s, teamwork: v }))}
                          chartVar="var(--chart-3)"
                          disabled={saving}
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                          <span className="text-xs text-muted-foreground">
                            Calculated overall (average of 3 scores)
                          </span>
                          <span className="flex items-center gap-2.5">
                            {selected.previousOverallScore !== null ? (
                              <CompactDelta
                                delta={liveOverall - selected.previousOverallScore}
                                label="vs prev"
                              />
                            ) : null}
                            <ScoreBadge score={liveOverall} showBandLabel />
                          </span>
                        </div>
                      </div>

                      <AiCopilotPanel
                        employeeId={selected.id}
                        employeeName={selected.name}
                        reviewMonth={month}
                        scores={scores}
                        roughNotes={roughNotes}
                        onRoughNotesChange={setRoughNotes}
                        comment={comment}
                        onCommentChange={(v) => {
                          setComment(v);
                          if (notice) setNotice(null);
                        }}
                        onDraftUsed={() => setAiAssisted(true)}
                        disabled={saving}
                      />

                      {saveError ? <InlineError message={saveError} /> : null}
                      {notice ? (
                        <div
                          role="status"
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-score-exceptional/30 bg-score-exceptional/10 px-4 py-3 text-sm text-foreground"
                        >
                          <span className="flex items-center gap-2">
                            <HugeiconsIcon
                              icon={CheckmarkCircle02Icon}
                              strokeWidth={2}
                              className="size-4 shrink-0 text-score-exceptional"
                            />
                            {notice}
                          </span>
                          {nextPendingEmployee && nextPendingEmployee.id !== selected.id ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                selectEmployee(nextPendingEmployee);
                                scrollRosterTo(nextPendingEmployee.id);
                              }}
                            >
                              Score next pending ({nextPendingEmployee.name.split(" ")[0]})
                            </Button>
                          ) : null}
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {scoreBand(liveOverall) === "critical" ||
                          scoreBand(liveOverall) === "watch"
                            ? "Consider scheduling a 1:1 follow-up for this score band."
                            : `Saving updates ${selected.name.split(" ")[0]}’s ${monthLabel(month)} check-in.`}
                        </p>
                        <Button size="lg" onClick={saveReview} disabled={saving || !selected}>
                          {saving ? (
                            <HugeiconsIcon
                              icon={Loading03Icon}
                              strokeWidth={2}
                              className="animate-spin"
                            />
                          ) : null}
                          {isEditing ? "Update monthly review" : "Save monthly review"}
                        </Button>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="history" className="mt-4">
                    {historyLoading ? (
                      <div className="grid gap-2.5" aria-label="Loading history">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
                        ))}
                      </div>
                    ) : historyError ? (
                      <InlineError message={historyError} />
                    ) : history.length === 0 ? (
                      <EmptyState
                        title="No earlier check-ins yet"
                        description={`Once ${selected.name.split(" ")[0]} has a saved review, the monthly history will appear here.`}
                      />
                    ) : (
                      <ul className="grid gap-3">
                        {history.slice(0, 6).map((r) => (
                          <li key={r.id} className="rounded-xl border border-border px-4 py-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-medium text-foreground">
                                {monthLabel(r.reviewMonth)}
                                {r.reviewMonth === month ? (
                                  <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[0.68rem] font-medium text-primary">
                                    This month
                                  </span>
                                ) : null}
                              </p>
                              <ScoreBadge score={r.overallScore} showBandLabel />
                            </div>
                            <div className="mt-2.5">
                              <ScoreDimensionBars
                                scores={{
                                  outputQuality: r.outputQuality,
                                  attendance: r.attendance,
                                  teamwork: r.teamwork,
                                }}
                                compact
                              />
                            </div>
                            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                              {r.comment}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-3 text-xs text-muted-foreground">
                      Full profile and history in the{" "}
                      <Link
                        href="/manager/team"
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        Team Directory
                      </Link>
                      .
                    </p>
                  </TabsContent>
                </Tabs>
              </motion.div>
            </AnimatePresence>
          )}
        </section>
      </div>
    </div>
  );
}
