"use client";

import * as React from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  ChevronDownIcon,
  Loading03Icon,
  Search01Icon,
  UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AddMemberDialog } from "@/components/manager/add-member-dialog";
import { BAND_LABELS, ScoreBadge, bandDotClass, scoreBand } from "@/components/shared/score-badge";
import { ScoreDimensionBars } from "@/components/shared/score-dimension-bars";
import { EmptyState, InlineError } from "@/components/shared/empty-state";
import {
  currentMonth,
  fetchJson,
  fmtScore,
  monthLabel,
  monthOptions,
  normalizeEmployeeDetail,
  normalizeEmployeesList,
  type EmployeeDetailData,
  type EmployeeListItem,
  type EmployeeProfile,
  type EmployeesListData,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "pending" | "reviewed";

function DimCell({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) {
    return <span className="font-mono text-xs text-muted-foreground/45">—</span>;
  }
  return (
    <span className="font-mono text-xs font-medium tabular-nums text-foreground">
      {fmtScore(value, 0)}
    </span>
  );
}

function CompactDelta({ delta }: { delta: number | null | undefined }) {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) {
    return <span className="font-mono text-xs text-muted-foreground/45">—</span>;
  }
  const rounded = Math.round(delta * 100) / 100;
  if (rounded === 0) {
    return <span className="font-mono text-xs tabular-nums text-muted-foreground">0.00</span>;
  }
  const up = rounded > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center justify-end gap-0.5 font-mono text-xs font-medium tabular-nums",
        up ? "text-score-exceptional" : "text-score-critical",
      )}
    >
      <HugeiconsIcon
        icon={up ? ArrowUp01Icon : ArrowDown01Icon}
        strokeWidth={2}
        className="size-3"
      />
      {up ? "+" : ""}
      {rounded.toFixed(2)}
    </span>
  );
}

function formatJoinedDate(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

function suggestNextCode(employees: EmployeeListItem[]): string {
  let maxNum = 0;
  for (const emp of employees) {
    const match = /^CG-(\d+)$/i.exec(emp.employeeCode.trim());
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `CG-${String(maxNum + 1).padStart(3, "0")}`;
}

export function TeamDirectory({ initialMonth }: { initialMonth: string }) {
  const [month, setMonth] = React.useState(initialMonth || currentMonth());
  const [data, setData] = React.useState<EmployeesListData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("All");
  const [status, setStatus] = React.useState<StatusFilter>("all");

  const [addOpen, setAddOpen] = React.useState(false);
  const [addedEmployee, setAddedEmployee] = React.useState<EmployeeProfile | null>(null);

  const [detailId, setDetailId] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<EmployeeDetailData | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);

  const load = React.useCallback(async (m: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const raw = await fetchJson<unknown>(`/api/employees?month=${encodeURIComponent(m)}`);
      setData(normalizeEmployeesList(raw));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load the team directory.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial mount: fetch inside the effect so state updates after data arrives.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await fetchJson<unknown>(`/api/employees?month=${encodeURIComponent(month)}`);
        if (!cancelled) setData(normalizeEmployeesList(raw));
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "Could not load the team directory.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Initial month only; later changes go through changeMonth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeMonth = (m: string) => {
    setMonth(m);
    const url = new URL(window.location.href);
    url.searchParams.set("month", m);
    window.history.replaceState(null, "", url.toString());
    void load(m);
  };

  const openDetail = async (emp: EmployeeListItem) => {
    setDetailId(emp.id);
    setDetail(null);
    setDetailLoading(true);
    setDetailError(null);
    try {
      const raw = await fetchJson<unknown>(`/api/employees/${emp.id}`);
      setDetail(normalizeEmployeeDetail(raw));
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Could not load this employee’s history.");
    } finally {
      setDetailLoading(false);
    }
  };

  const employees = React.useMemo(() => data?.employees ?? [], [data]);

  const departmentNames = React.useMemo(() => {
    const set = new Set<string>();
    for (const e of employees) {
      if (e.department) set.add(e.department);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [employees]);

  const scopedByDeptAndSearch = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (dept !== "All" && e.department !== dept) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        e.jobTitle.toLowerCase().includes(q)
      );
    });
  }, [employees, search, dept]);

  const statusCounts = React.useMemo(() => {
    let pending = 0;
    let reviewed = 0;
    for (const e of scopedByDeptAndSearch) {
      if (e.currentReview) reviewed += 1;
      else pending += 1;
    }
    return { all: scopedByDeptAndSearch.length, pending, reviewed };
  }, [scopedByDeptAndSearch]);

  const filtered = React.useMemo(() => {
    if (status === "pending") return scopedByDeptAndSearch.filter((e) => !e.currentReview);
    if (status === "reviewed") return scopedByDeptAndSearch.filter((e) => Boolean(e.currentReview));
    return scopedByDeptAndSearch;
  }, [scopedByDeptAndSearch, status]);

  const months = React.useMemo(() => monthOptions(8), []);
  const selectedRow = employees.find((e) => e.id === detailId) ?? null;
  const nextSuggestedCode = React.useMemo(() => suggestNextCode(employees), [employees]);

  const totalEmployees = data?.summary.totalEmployees ?? employees.length;
  const reviewedCount = data?.summary.reviewedCount ?? employees.filter((e) => e.currentReview).length;
  const pendingCount = data?.summary.pendingCount ?? Math.max(0, totalEmployees - reviewedCount);
  const teamAverage = data?.summary.teamAverage ?? null;
  const completionPct =
    totalEmployees > 0 ? Math.round((reviewedCount / totalEmployees) * 100) : 0;
  const teamBand = scoreBand(teamAverage);

  const hasActiveFilters = Boolean(search.trim()) || dept !== "All" || status !== "all";

  const clearFilters = () => {
    setSearch("");
    setDept("All");
    setStatus("all");
  };

  const handleEmployeeCreated = (created: EmployeeProfile) => {
    setAddOpen(false);
    setAddedEmployee(created);
    setDept("All");
    setStatus("all");
    setSearch("");
    void load(month);
  };

  const detailProfile = detail?.employee ?? selectedRow;
  const joinedLabel = formatJoinedDate(detailProfile?.joinedAt);

  return (
    <div className="grid gap-6">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Team Directory
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Roster, monthly check-in coverage, and performance history for {monthLabel(month)}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <select
              id="team-month"
              value={month}
              onChange={(e) => changeMonth(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm font-medium outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-label="Directory month"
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

          <Button size="lg" onClick={() => setAddOpen(true)} className="h-9 px-3.5">
            <HugeiconsIcon icon={UserAdd01Icon} strokeWidth={2} data-icon="inline-start" />
            Add member
          </Button>
        </div>
      </div>

      {/* Quiet hairline summary strip */}
      <section
        aria-label="Team summary"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4"
      >
        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Team size</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading && !data ? "—" : totalEmployees}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Across {departmentNames.length || 5} departments
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStatus((cur) => (cur === "reviewed" ? "all" : "reviewed"))}
          aria-pressed={status === "reviewed"}
          className={cn(
            "bg-card px-4 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
            status === "reviewed" && "bg-primary/[0.04]",
          )}
        >
          <p className="text-xs text-muted-foreground">Reviewed</p>
          <p className="mt-1 font-heading text-xl font-semibold tabular-nums text-foreground">
            {loading && !data ? "—" : reviewedCount}
            <span className="ml-1 text-sm font-normal text-muted-foreground">
              / {loading && !data ? "—" : totalEmployees}
            </span>
          </p>
          <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
            {loading && !data ? "Loading…" : `${completionPct}% complete`}
          </p>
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
                : "Awaiting review"}
          </p>
        </button>

        <div className="bg-card px-4 py-3.5">
          <p className="text-xs text-muted-foreground">Team average</p>
          <p className="mt-1 flex items-center gap-2 font-heading text-xl font-semibold tabular-nums text-foreground">
            <span>{loading && !data ? "—" : fmtScore(teamAverage)}</span>
            {teamAverage !== null ? (
              <span className="text-sm font-normal text-muted-foreground">/ 5</span>
            ) : null}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            {teamBand !== "none" ? (
              <>
                <span className={cn("size-1.5 rounded-full", bandDotClass(teamBand))} aria-hidden />
                <span>{BAND_LABELS[teamBand]}</span>
              </>
            ) : (
              <span>No scores this month</span>
            )}
          </p>
        </div>
      </section>

      {addedEmployee ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-score-exceptional/30 bg-score-exceptional/10 px-4 py-3"
        >
          <div className="flex items-center gap-2.5 text-sm text-foreground">
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              strokeWidth={2}
              className="size-4 shrink-0 text-score-exceptional"
            />
            <span>
              Added <span className="font-medium">{addedEmployee.name}</span>
              {addedEmployee.employeeCode ? (
                <span className="ml-1 font-mono text-xs text-muted-foreground">
                  ({addedEmployee.employeeCode})
                </span>
              ) : null}{" "}
              to {addedEmployee.department}.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              render={
                <Link href={`/manager?employeeId=${addedEmployee.id}&month=${month}`} />
              }
            >
              Score for {monthLabel(month)}
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => setAddedEmployee(null)}
              aria-label="Dismiss confirmation"
            >
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            </Button>
          </div>
        </div>
      ) : null}

      {/* Unified toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 lg:max-w-xs">
          <HugeiconsIcon
            icon={Search01Icon}
            strokeWidth={2}
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, role, or code…"
            aria-label="Search team directory"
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

        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center lg:ml-auto">
          <div className="relative w-full sm:w-auto">
            <select
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              aria-label="Filter by department"
              className="h-9 w-full appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-auto"
            >
              <option value="All">All departments</option>
              {departmentNames.map((d) => (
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

          <div
            className="grid h-9 w-full grid-cols-3 items-center rounded-lg border border-border bg-muted/45 p-0.5 sm:inline-flex sm:w-auto"
            role="group"
            aria-label="Filter by review status"
          >
            {(
              [
                ["all", "All", statusCounts.all],
                ["pending", "Pending", statusCounts.pending],
                ["reviewed", "Reviewed", statusCounts.reviewed],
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
                    "inline-flex h-7.5 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{label}</span>
                  <span className="font-mono text-[0.7rem] tabular-nums text-muted-foreground">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters ? (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-muted-foreground">
              Reset
            </Button>
          ) : null}
        </div>
      </div>

      {loadError ? <InlineError message={`Could not load the directory: ${loadError}`} /> : null}

      {/* Directory table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {loading ? (
          <div className="grid gap-2 p-4" aria-label="Loading directory">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-13 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={
                employees.length === 0
                  ? "No team members yet"
                  : "No team members match these filters"
              }
              description={
                employees.length === 0
                  ? "Add your first employee to start tracking monthly scores and feedback."
                  : "Try clearing the search or switching department and review status filters."
              }
              action={
                employees.length === 0 ? (
                  <Button size="sm" onClick={() => setAddOpen(true)}>
                    <HugeiconsIcon icon={UserAdd01Icon} strokeWidth={2} data-icon="inline-start" />
                    Add member
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="pl-4 text-xs font-medium text-muted-foreground">
                    Member
                  </TableHead>
                  <TableHead className="hidden text-xs font-medium text-muted-foreground sm:table-cell">
                    ID
                  </TableHead>
                  <TableHead className="hidden text-xs font-medium text-muted-foreground md:table-cell">
                    Department
                  </TableHead>
                  <TableHead className="hidden w-18 text-right text-xs font-medium text-muted-foreground lg:table-cell">
                    Output
                  </TableHead>
                  <TableHead className="hidden w-18 text-right text-xs font-medium text-muted-foreground lg:table-cell">
                    Attend.
                  </TableHead>
                  <TableHead className="hidden w-20 text-right text-xs font-medium text-muted-foreground lg:table-cell">
                    Teamwork
                  </TableHead>
                  <TableHead className="text-right text-xs font-medium text-muted-foreground">
                    Overall
                  </TableHead>
                  <TableHead className="hidden w-20 text-right text-xs font-medium text-muted-foreground sm:table-cell">
                    Change
                  </TableHead>
                  <TableHead className="pr-4 text-right text-xs font-medium text-muted-foreground">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((emp) => {
                  const isReviewed = Boolean(emp.currentReview);
                  return (
                    <TableRow
                      key={emp.id}
                      className="group cursor-pointer hover:bg-muted/35"
                      onClick={() => void openDetail(emp)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          void openDetail(emp);
                        }
                      }}
                      aria-label={`View ${emp.name} history`}
                    >
                      <TableCell className="py-3.5 pl-4">
                        <span className="flex items-center gap-3">
                          <Avatar className="bg-primary/10">
                            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                              {emp.avatarInitials}
                            </AvatarFallback>
                          </Avatar>
                          <span className="min-w-0 leading-tight">
                            <span className="block truncate text-sm font-medium text-foreground">
                              {emp.name}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {emp.jobTitle}
                            </span>
                          </span>
                        </span>
                      </TableCell>
                      <TableCell className="hidden py-3.5 font-mono text-xs tabular-nums text-muted-foreground sm:table-cell">
                        {emp.employeeCode}
                      </TableCell>
                      <TableCell className="hidden py-3.5 text-sm text-muted-foreground md:table-cell">
                        {emp.department}
                      </TableCell>
                      <TableCell className="hidden py-3.5 text-right lg:table-cell">
                        <DimCell value={emp.currentReview?.outputQuality} />
                      </TableCell>
                      <TableCell className="hidden py-3.5 text-right lg:table-cell">
                        <DimCell value={emp.currentReview?.attendance} />
                      </TableCell>
                      <TableCell className="hidden py-3.5 text-right lg:table-cell">
                        <DimCell value={emp.currentReview?.teamwork} />
                      </TableCell>
                      <TableCell className="py-3.5 text-right">
                        {isReviewed ? (
                          <ScoreBadge score={emp.currentReview?.overallScore ?? null} />
                        ) : (
                          <span className="font-mono text-xs text-muted-foreground/45">—</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden py-3.5 text-right sm:table-cell">
                        <CompactDelta delta={emp.delta} />
                      </TableCell>
                      <TableCell className="py-3.5 pr-4 text-right">
                        {isReviewed ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-score-exceptional">
                            <span className="size-1.5 rounded-full bg-score-exceptional" aria-hidden />
                            Reviewed
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-end gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                              <span className="size-1.5 rounded-full bg-score-watch" aria-hidden />
                              Pending
                            </span>
                            <Link
                              href={`/manager?employeeId=${emp.id}&month=${month}`}
                              onClick={(e) => e.stopPropagation()}
                              className="rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                            >
                              Score
                            </Link>
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <span className="font-mono tabular-nums">
          Showing {filtered.length} of {employees.length} team members
        </span>
        <span>Select any row to inspect history or open in Review Studio.</span>
      </div>

      <AddMemberDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        existingDepartments={departmentNames}
        nextSuggestedCode={nextSuggestedCode}
        onCreated={handleEmployeeCreated}
      />

      {/* Employee history drawer */}
      <Sheet open={detailId !== null} onOpenChange={(open) => !open && setDetailId(null)}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
          <SheetHeader className="border-b border-border px-5 py-4 pr-12">
            <div className="flex items-start gap-3">
              <Avatar size="lg" className="bg-primary/10">
                <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                  {detailProfile?.avatarInitials ?? "TM"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <SheetTitle className="truncate">
                  {detailProfile?.name ?? "Employee"}
                </SheetTitle>
                <SheetDescription className="mt-0.5">
                  {detailProfile?.jobTitle}, {detailProfile?.department}
                </SheetDescription>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {detailProfile?.employeeCode ? (
                    <span className="font-mono tabular-nums text-foreground/80">
                      {detailProfile.employeeCode}
                    </span>
                  ) : null}
                  {detailProfile?.email ? <span className="truncate">{detailProfile.email}</span> : null}
                  {joinedLabel ? <span>Joined {joinedLabel}</span> : null}
                </div>
              </div>
            </div>
          </SheetHeader>

          <div className="grid gap-5 px-5 py-5">
            {selectedRow ? (
              <Button
                className="w-full"
                render={
                  <Link href={`/manager?employeeId=${selectedRow.id}&month=${month}`} />
                }
              >
                {selectedRow.currentReview
                  ? `Edit ${monthLabel(month)} review`
                  : `Score ${selectedRow.name.split(" ")[0]} for ${monthLabel(month)}`}
              </Button>
            ) : null}

            {detailLoading ? (
              <div className="grid gap-2.5" aria-label="Loading employee history">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="animate-spin" />
                  Loading full history…
                </div>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : detailError ? (
              <InlineError message={detailError} />
            ) : detail ? (
              <div className="grid gap-5">
                <div className="rounded-xl border border-border bg-muted/25 p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">All-time averages</p>
                    <p className="font-mono text-xs tabular-nums text-muted-foreground">
                      Overall {fmtScore(detail.averages.overallAvg)} / 5
                    </p>
                  </div>
                  <div className="mt-3">
                    <ScoreDimensionBars
                      scores={{
                        outputQuality: detail.averages.outputQualityAvg,
                        attendance: detail.averages.attendanceAvg,
                        teamwork: detail.averages.teamworkAvg,
                      }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-muted-foreground">
                    Based on {detail.reviews.length} recorded check-in
                    {detail.reviews.length === 1 ? "" : "s"}.
                  </p>
                </div>

                <div className="grid gap-3">
                  <p className="text-sm font-medium text-foreground">Monthly history</p>
                  {detail.reviews.length === 0 ? (
                    <EmptyState
                      title="No check-ins recorded yet"
                      description="Once their first monthly review is saved, scores and feedback will appear here."
                    />
                  ) : (
                    detail.reviews.map((r) => (
                      <article key={r.id} className="rounded-xl border border-border bg-card px-4 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-foreground">
                            {monthLabel(r.reviewMonth)}
                          </p>
                          <ScoreBadge score={r.overallScore} showBandLabel />
                        </div>
                        <div className="mt-3">
                          <ScoreDimensionBars
                            scores={{
                              outputQuality: r.outputQuality,
                              attendance: r.attendance,
                              teamwork: r.teamwork,
                            }}
                            compact
                          />
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-foreground/85">
                          {r.comment}
                        </p>
                        {r.managerName ? (
                          <p className="mt-2 text-xs text-muted-foreground">
                            Reviewed by {r.managerName}
                          </p>
                        ) : null}
                      </article>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
