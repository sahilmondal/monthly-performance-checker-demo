"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkCircle02Icon,
  ChevronDownIcon,
  Loading03Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScoreBadge, scoreBand } from "@/components/shared/score-badge";
import { ScoreDimensionBars } from "@/components/shared/score-dimension-bars";
import { DeltaPill } from "@/components/shared/delta-pill";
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

  const loadRoster = React.useCallback(
    async (m: string, preferredId?: string | null) => {
      setLoading(true);
      setLoadError(null);
      try {
        const raw = await fetchJson<unknown>(`/api/employees?month=${encodeURIComponent(m)}`);
        const list = normalizeEmployeesList(raw);
        setData(list);
        const wanted =
          preferredId ??
          (selectedId && list.employees.some((e) => e.id === selectedId) ? selectedId : null) ??
          initialEmployeeId ??
          null;
        const next =
          list.employees.find((e) => e.id === wanted) ??
          list.employees.find((e) => !e.currentReview) ??
          list.employees[0] ??
          null;
        setSelectedId(next?.id ?? null);
        syncComposer(next);
        if (next) void loadHistory(next.id);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Could not load the team roster.");
      } finally {
        setLoading(false);
      }
    },
    [selectedId, initialEmployeeId, syncComposer, loadHistory],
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
        const next =
          list.employees.find((e) => e.id === wanted) ??
          list.employees.find((e) => !e.currentReview) ??
          list.employees[0] ??
          null;
        setSelectedId(next?.id ?? null);
        syncComposer(next);
        if (next) void loadHistory(next.id);
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "Could not load the team roster.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Mount / server-provided month only; later changes go through changeMonth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMonth]);

  const changeMonth = (m: string) => {
    setMonth(m);
    const url = new URL(window.location.href);
    url.searchParams.set("month", m);
    window.history.replaceState(null, "", url.toString());
    void loadRoster(m);
  };

  const selectEmployee = (emp: EmployeeListItem) => {
    setSelectedId(emp.id);
    syncComposer(emp);
    setTab("write");
    void loadHistory(emp.id);
    const url = new URL(window.location.href);
    url.searchParams.set("employeeId", emp.id);
    url.searchParams.set("month", month);
    window.history.replaceState(null, "", url.toString());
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
        e.employeeCode.toLowerCase().includes(q)
      );
    });
  }, [employees, search, status]);

  const summary = data?.summary;
  const reviewedCount = summary?.reviewedCount ?? employees.filter((e) => e.currentReview).length;
  const total = summary?.totalEmployees ?? employees.length;
  const teamAvg = summary?.teamAverage ?? avg(employees.map((e) => e.currentReview?.overallScore).filter((v): v is number => v != null));
  const prevAvg = avg(employees.map((e) => e.previousOverallScore).filter((v): v is number => v != null));
  const teamDelta = teamAvg !== null && prevAvg !== null ? teamAvg - prevAvg : null;
  const flagged = employees.filter(
    (e) => (e.currentReview?.overallScore ?? 10) < 3.2 || (e.delta !== null && e.delta <= -0.5),
  ).length;

  const completionPct = total > 0 ? Math.round((reviewedCount / total) * 100) : 0;
  const liveOverall = (scores.outputQuality + scores.attendance + scores.teamwork) / 3;
  const isEditing = Boolean(selected?.currentReview);
  const commentTooShort = comment.trim().length < 10;

  const saveReview = async () => {
    if (!selected) return;
    if (commentTooShort) {
      setSaveError("Add at least 10 characters of specific feedback before saving — this is what the employee will read.");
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
        `Review saved for ${selected.name} (${monthLabel(month)})${result?.isUpdate ? " — updated existing check-in" : ""}.`,
      );
      if (saved) {
        setData((prev) => {
          if (!prev) return prev;
          const nextEmployees = prev.employees.map((e) =>
            e.id === selected.id ? { ...e, currentReview: saved, delta: e.previousOverallScore !== null ? saved.overallScore - e.previousOverallScore : e.delta } : e,
          );
          const reviewed = nextEmployees.filter((e) => e.currentReview).length;
          return {
            ...prev,
            employees: nextEmployees,
            summary: {
              ...prev.summary,
              reviewedCount: reviewed,
              pendingCount: Math.max(0, nextEmployees.length - reviewed),
              teamAverage: avg(nextEmployees.map((e) => e.currentReview?.overallScore).filter((v): v is number => v != null)) ?? prev.summary.teamAverage,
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
      setSaveError(e instanceof Error ? e.message : "Could not save this review. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const months = React.useMemo(() => monthOptions(8), []);

  return (
    <div className="grid gap-6">
      {/* Page heading + month control */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Review Studio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Score the team for {monthLabel(month)} — pick a person, set three scores, write the note.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="review-month" className="text-sm text-muted-foreground">
            Review month
          </label>
          <div className="relative">
            <select
              id="review-month"
              value={month}
              onChange={(e) => changeMonth(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm font-medium shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-4">
        <div className="border-r border-border px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Reviewed</p>
            <span className="font-mono text-[0.7rem] tabular-nums text-primary">
              {completionPct}%
            </span>
          </div>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
            {reviewedCount}
            <span className="text-sm font-normal text-muted-foreground"> / {total}</span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={false}
              animate={{ width: `${completionPct}%` }}
              transition={CRYSTAL_SPRING}
            />
          </div>
        </div>
        <div className="border-border px-4 py-3.5 lg:border-r">
          <p className="text-xs text-muted-foreground">Team average</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
            {fmtScore(teamAvg)} <span className="text-sm font-normal text-muted-foreground">/ 5.00</span>
          </p>
        </div>
        <div className="border-t border-r border-border px-4 py-3.5 lg:border-t-0">
          <p className="text-xs text-muted-foreground">Month over month</p>
          <div className="mt-1.5">
            <DeltaPill delta={teamDelta} suffix="team avg" />
          </div>
        </div>
        <div className="border-t border-border px-4 py-3.5 lg:border-t-0">
          <p className="text-xs text-muted-foreground">Flagged for follow-up</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums">
            {flagged}
            <span className="ml-1.5 align-middle font-sans text-xs font-normal text-muted-foreground">
              below 3.2 or down 0.5+
            </span>
          </p>
        </div>
      </div>

      {loadError ? (
        <InlineError message={`Could not load the roster: ${loadError}`} />
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(300px,380px)_1fr]">
        {/* Roster */}
        <section aria-label="Employee roster" className="rounded-xl border border-border bg-card">
          <div className="border-b border-border p-3.5">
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
                className="pl-9"
              />
            </div>
            <div className="mt-2.5 flex gap-1.5" role="group" aria-label="Filter by review status">
              {(
                [
                  ["all", `All (${total})`],
                  ["pending", `Pending (${Math.max(0, total - reviewedCount)})`],
                  ["reviewed", `Reviewed (${reviewedCount})`],
                ] as Array<[StatusFilter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatus(key)}
                  aria-pressed={status === key}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    status === key
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[34rem] overflow-y-auto p-2">
            {loading ? (
              <div className="grid gap-1.5 p-1" aria-label="Loading roster">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                No one matches this filter for {monthLabel(month)}.
              </p>
            ) : (
              <ul className="grid gap-1">
                {filtered.map((emp) => {
                  const isSelected = emp.id === selectedId;
                  return (
                    <li key={emp.id} className="relative">
                      <button
                        type="button"
                        onClick={() => selectEmployee(emp)}
                        aria-current={isSelected ? "true" : undefined}
                        className={cn(
                          "relative flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                          isSelected
                            ? "border-primary/45 bg-primary/[0.06]"
                            : "border-transparent hover:bg-accent/70",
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
                            {emp.department} · <span className="font-mono tabular-nums">{emp.employeeCode}</span>
                          </span>
                        </span>
                        {emp.currentReview ? (
                          <ScoreBadge score={emp.currentReview.overallScore} digits={1} />
                        ) : (
                          <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[0.68rem] font-medium text-muted-foreground">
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

        {/* Composer */}
        <section aria-label="Review composer" className="min-w-0 rounded-xl border border-border bg-card">
          {!selected ? (
            <div className="p-5">
              <EmptyState
                title={loading ? "Loading the roster…" : "Select an employee to score"}
                description="Choose someone from the roster to write their monthly check-in."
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
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar size="lg" className="bg-primary/10">
                    <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                      {selected.avatarInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="leading-tight">
                    <h2 className="font-heading text-lg font-semibold">{selected.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {selected.jobTitle} · {selected.department}
                    </p>
                    <p className="mt-0.5 font-mono text-[0.68rem] tabular-nums text-muted-foreground">
                      {selected.employeeCode} · {selected.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    {isEditing ? `Editing ${monthLabel(month)} review` : `New ${monthLabel(month)} review`}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Prev month</span>
                    <ScoreBadge score={selected.previousOverallScore} digits={2} />
                    <DeltaPill delta={selected.delta} suffix={null} />
                  </div>
                </div>
              </div>

              <Tabs value={tab} onValueChange={setTab} className="px-5 py-4">
                <TabsList variant="line" aria-label="Composer tabs">
                  <TabsTrigger value="write">Write review</TabsTrigger>
                  <TabsTrigger value="history">
                    Recent history{history.length ? ` (${history.length})` : ""}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="write" className="mt-4">
                  <div className="grid gap-4">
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

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/45 px-3.5 py-2.5">
                      <span className="text-sm text-muted-foreground">
                        Live overall{" "}
                        <span className="font-normal">(average of 3 scores)</span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <DeltaPill
                          delta={
                            selected.previousOverallScore !== null
                              ? liveOverall - selected.previousOverallScore
                              : null
                          }
                          suffix="vs prev"
                        />
                        <ScoreBadge score={liveOverall} showBandLabel />
                        <span className="font-mono text-sm font-semibold tabular-nums">
                          {liveOverall.toFixed(2)} / 5.00
                        </span>
                      </span>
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
                      <p role="status" className="flex items-center gap-2 rounded-lg border border-score-exceptional/30 bg-score-exceptional/10 px-3.5 py-2.5 text-sm text-foreground">
                        <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4 shrink-0 text-score-exceptional" />
                        {notice}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Saving updates {selected.name.split(" ")[0]}’s {monthLabel(month)} record.
                        The employee sees it in their timeline immediately.
                        {scoreBand(liveOverall) === "critical" || scoreBand(liveOverall) === "watch"
                          ? " Consider a 1:1 follow-up for this score band."
                          : ""}
                      </p>
                      <Button size="lg" onClick={saveReview} disabled={saving || !selected}>
                        {saving ? (
                          <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
                        ) : null}
                        {isEditing ? "Update monthly review" : "Save monthly review"}
                      </Button>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="history" className="mt-4">
                  {historyLoading ? (
                    <div className="grid gap-2" aria-label="Loading history">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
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
                        <li key={r.id} className="rounded-lg border border-border px-4 py-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium">
                              {monthLabel(r.reviewMonth)}
                              {r.reviewMonth === month ? (
                                <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[0.68rem] font-medium text-primary">
                                  This month
                                </span>
                              ) : null}
                            </p>
                            <ScoreBadge score={r.overallScore} />
                          </div>
                          <div className="mt-2.5">
                            <ScoreDimensionBars
                              scores={{ outputQuality: r.outputQuality, attendance: r.attendance, teamwork: r.teamwork }}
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
                    Full record in the{" "}
                    <Link href="/manager/team" className="font-medium text-primary underline-offset-4 hover:underline">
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
