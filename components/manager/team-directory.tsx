"use client";

import * as React from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ChevronDownIcon,
  Loading03Icon,
  Search01Icon,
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
import { ScoreBadge } from "@/components/shared/score-badge";
import { ScoreDimensionBars } from "@/components/shared/score-dimension-bars";
import { DeltaPill } from "@/components/shared/delta-pill";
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
  type EmployeesListData,
} from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "pending" | "reviewed";

function DimCell({ value }: { value: number | null | undefined }) {
  return (
    <span className="font-mono text-xs tabular-nums text-foreground">
      {value === null || value === undefined ? "—" : fmtScore(value, 0)}
    </span>
  );
}

export function TeamDirectory({ initialMonth }: { initialMonth: string }) {
  const [month, setMonth] = React.useState(initialMonth || currentMonth());
  const [data, setData] = React.useState<EmployeesListData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("All");
  const [status, setStatus] = React.useState<StatusFilter>("all");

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
  const departments = React.useMemo(() => {
    const set = new Set<string>();
    employees.forEach((e) => e.department && set.add(e.department));
    return ["All", ...Array.from(set)];
  }, [employees]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (dept !== "All" && e.department !== dept) return false;
      if (status === "pending" && e.currentReview) return false;
      if (status === "reviewed" && !e.currentReview) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        e.jobTitle.toLowerCase().includes(q)
      );
    });
  }, [employees, search, dept, status]);

  const months = React.useMemo(() => monthOptions(8), []);
  const selectedRow = employees.find((e) => e.id === detailId) ?? null;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Team Directory
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            All {data?.summary.totalEmployees ?? employees.length} team members for{" "}
            {monthLabel(month)} — select a row for full history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="team-month" className="text-sm text-muted-foreground">
            Month
          </label>
          <div className="relative">
            <select
              id="team-month"
              value={month}
              onChange={(e) => changeMonth(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm font-medium shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 lg:max-w-sm">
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
        <div className="flex gap-1.5 lg:ml-auto" role="group" aria-label="Filter by review status">
          {(
            [
              ["all", "All"],
              ["pending", "Pending"],
              ["reviewed", "Reviewed"],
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
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loadError ? <InlineError message={`Could not load the directory: ${loadError}`} /> : null}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {loading ? (
          <div className="grid gap-2 p-4" aria-label="Loading directory">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No team members match these filters"
              description="Try clearing the search or choosing a different department and status."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setDept("All");
                    setStatus("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Employee</TableHead>
                  <TableHead className="hidden md:table-cell">Department</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Output</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Attend.</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Teamwork</TableHead>
                  <TableHead className="text-right">Overall</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">MoM</TableHead>
                  <TableHead className="pr-4 text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((emp) => (
                  <TableRow
                    key={emp.id}
                    className="cursor-pointer"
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
                    <TableCell className="pl-4">
                      <span className="flex items-center gap-2.5">
                        <Avatar size="sm" className="bg-primary/10">
                          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                            {emp.avatarInitials}
                          </AvatarFallback>
                        </Avatar>
                        <span className="leading-tight">
                          <span className="block text-sm font-medium text-foreground">{emp.name}</span>
                          <span className="block font-mono text-[0.68rem] tabular-nums text-muted-foreground">
                            {emp.employeeCode} · {emp.jobTitle}
                          </span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                      {emp.department}
                    </TableCell>
                    <TableCell className="hidden text-right lg:table-cell">
                      <DimCell value={emp.currentReview?.outputQuality} />
                    </TableCell>
                    <TableCell className="hidden text-right lg:table-cell">
                      <DimCell value={emp.currentReview?.attendance} />
                    </TableCell>
                    <TableCell className="hidden text-right lg:table-cell">
                      <DimCell value={emp.currentReview?.teamwork} />
                    </TableCell>
                    <TableCell className="text-right">
                      <ScoreBadge score={emp.currentReview?.overallScore ?? null} />
                    </TableCell>
                    <TableCell className="hidden text-right sm:table-cell">
                      <DeltaPill delta={emp.delta} suffix={null} />
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {emp.currentReview ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-score-exceptional">
                          <span className="size-1.5 rounded-full bg-score-exceptional" aria-hidden />
                          Reviewed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                          <span className="size-1.5 rounded-full bg-muted-foreground/40" aria-hidden />
                          Pending
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <p className="font-mono text-xs tabular-nums text-muted-foreground">
        Showing {filtered.length} of {employees.length} · {monthLabel(month)} · team average{" "}
        {fmtScore(data?.summary.teamAverage ?? null)} / 5.00
      </p>

      <Sheet open={detailId !== null} onOpenChange={(open) => !open && setDetailId(null)}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
          <SheetHeader className="border-b border-border px-5 py-4">
            <SheetTitle>{detail?.employee.name ?? selectedRow?.name ?? "Employee"}</SheetTitle>
            <SheetDescription>
              {detail?.employee.jobTitle ?? selectedRow?.jobTitle} ·{" "}
              {detail?.employee.department ?? selectedRow?.department}
              {detail?.employee.employeeCode ?? selectedRow?.employeeCode
                ? ` · ${detail?.employee.employeeCode ?? selectedRow?.employeeCode}`
                : ""}
            </SheetDescription>
          </SheetHeader>

          <div className="px-5 py-4">
            {detailLoading ? (
              <div className="grid gap-2" aria-label="Loading employee history">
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
                <div>
                  <p className="text-sm font-medium text-foreground">Dimension averages (all recorded months)</p>
                  <div className="mt-2.5">
                    <ScoreDimensionBars
                      scores={{
                        outputQuality: detail.averages.outputQualityAvg,
                        attendance: detail.averages.attendanceAvg,
                        teamwork: detail.averages.teamworkAvg,
                      }}
                    />
                  </div>
                  <p className="mt-2 font-mono text-xs tabular-nums text-muted-foreground">
                    Overall average {fmtScore(detail.averages.overallAvg)} / 5.00 across{" "}
                    {detail.reviews.length} check-in{detail.reviews.length === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="grid gap-3">
                  <p className="text-sm font-medium text-foreground">Monthly history</p>
                  {detail.reviews.length === 0 ? (
                    <EmptyState
                      title="No check-ins recorded yet"
                      description="This employee will appear here once their first monthly review is saved."
                    />
                  ) : (
                    detail.reviews.map((r) => (
                      <article key={r.id} className="rounded-lg border border-border px-4 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium">{monthLabel(r.reviewMonth)}</p>
                          <ScoreBadge score={r.overallScore} />
                        </div>
                        <div className="mt-2.5">
                          <ScoreDimensionBars
                            scores={{ outputQuality: r.outputQuality, attendance: r.attendance, teamwork: r.teamwork }}
                            compact
                          />
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed text-foreground/85">{r.comment}</p>
                        {r.managerName ? (
                          <p className="mt-1.5 text-xs text-muted-foreground">Reviewed by {r.managerName}</p>
                        ) : null}
                      </article>
                    ))
                  )}
                </div>

                {selectedRow ? (
                  <Button
                    className="w-full"
                    render={
                      <Link href={`/manager?employeeId=${selectedRow.id}&month=${month}`} />
                    }
                  >
                    Score {selectedRow.name.split(" ")[0]} for {monthLabel(month)}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
