import "server-only";

import { and, count, desc, eq, ilike, inArray, lt, max } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db";
import { reviews, users } from "@/db/schema";
import type { Review, User } from "@/db/schema";

/* ------------------------------------------------------------------ */
/* DTOs                                                               */
/* ------------------------------------------------------------------ */

export type ReviewDTO = {
  id: string;
  employeeId: string;
  managerId: string;
  reviewMonth: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  overallScore: number;
  comment: string;
  aiAssisted: boolean;
  createdAt: string;
  updatedAt: string;
  employeeName?: string;
  employeeCode?: string;
  managerName?: string;
};

export type EmployeeProfileDTO = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  avatarInitials: string;
  role: "manager" | "employee";
  joinedAt: string;
};

export type EmployeeListItemDTO = EmployeeProfileDTO & {
  currentReview: ReviewDTO | null;
  previousOverallScore: number | null;
  delta: number | null;
  trailing3Avg: number | null;
  status: "reviewed" | "pending";
};

export type RosterSummary = {
  totalEmployees: number;
  reviewedCount: number;
  pendingCount: number;
  teamAverage: number | null;
};

export type RosterResult = {
  month: string;
  summary: RosterSummary;
  employees: EmployeeListItemDTO[];
};

export type EmployeeAverages = {
  outputQualityAvg: number | null;
  attendanceAvg: number | null;
  teamworkAvg: number | null;
  overallAvg: number | null;
};

export type EmployeeDetailResult = {
  employee: EmployeeProfileDTO;
  averages: EmployeeAverages;
  reviews: ReviewDTO[];
};

export type MonthlyTrendPoint = {
  reviewMonth: string;
  avgOutputQuality: number | null;
  avgAttendance: number | null;
  avgTeamwork: number | null;
  avgOverall: number | null;
  reviewCount: number;
};

export type DepartmentBreakdownItem = {
  department: string;
  employeeCount: number;
  reviewedCount: number;
  avgOutputQuality: number | null;
  avgAttendance: number | null;
  avgTeamwork: number | null;
  avgOverall: number | null;
};

export type AttentionItem = {
  employee: EmployeeProfileDTO;
  currentReview: ReviewDTO;
  previousOverallScore: number | null;
  delta: number | null;
  reason: string;
  // Flat aliases for tolerant clients (same values, duplicated).
  employeeId: string;
  employeeName: string;
  department: string;
  overallScore: number;
};

export type TopPerformerItem = {
  employee: EmployeeProfileDTO;
  currentReview: ReviewDTO;
  // Flat aliases for tolerant clients (same values, duplicated).
  employeeId: string;
  employeeName: string;
  department: string;
  overallScore: number;
};

export type TeamAnalyticsResult = {
  month: string;
  monthlyTrend: MonthlyTrendPoint[];
  departmentBreakdown: DepartmentBreakdownItem[];
  attentionQueue: AttentionItem[];
  topPerformers: TopPerformerItem[];
};

/* ------------------------------------------------------------------ */
/* Month helpers (YYYY-MM)                                            */
/* ------------------------------------------------------------------ */

export function isValidMonth(month: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

export function currentMonth(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${mm}`;
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  const year = Math.floor(idx / 12);
  const mon = (idx % 12) + 1;
  return `${year}-${String(mon).padStart(2, "0")}`;
}

export function previousMonth(month: string): string {
  return addMonths(month, -1);
}

/** Ascending list of `n` months ending at (and including) `endMonth`. */
export function lastNMonths(endMonth: string, n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(addMonths(endMonth, -i));
  return out;
}

export function round2(value: number): number {
  return Number(value.toFixed(2));
}

/* ------------------------------------------------------------------ */
/* Mappers                                                            */
/* ------------------------------------------------------------------ */

export function toReviewDTO(
  row: Review,
  extras?: { employeeName?: string; employeeCode?: string; managerName?: string },
): ReviewDTO {
  return {
    id: row.id,
    employeeId: row.employeeId,
    managerId: row.managerId,
    reviewMonth: row.reviewMonth,
    outputQuality: row.outputQuality,
    attendance: row.attendance,
    teamwork: row.teamwork,
    overallScore: Number(row.overallScore),
    comment: row.comment,
    aiAssisted: row.aiAssisted,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...extras,
  };
}

export function toEmployeeDTO(user: User): EmployeeProfileDTO {
  return {
    id: user.id,
    employeeCode: user.employeeCode,
    name: user.name,
    email: user.email,
    department: user.department,
    jobTitle: user.jobTitle,
    avatarInitials: user.avatarInitials,
    role: user.role,
    joinedAt: user.joinedAt.toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* Users                                                              */
/* ------------------------------------------------------------------ */

export async function getUserById(id: string): Promise<User | null> {
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1);
  return rows[0] ?? null;
}

export async function getUserByEmployeeCode(code: string): Promise<User | null> {
  const rows = await db
    .select()
    .from(users)
    .where(ilike(users.employeeCode, code.trim()))
    .limit(1);
  return rows[0] ?? null;
}

export async function getNextEmployeeCode(): Promise<string> {
  const rows = await db.select({ code: users.employeeCode }).from(users);
  let maxNum = 0;
  for (const row of rows) {
    const match = /^CG-(\d+)$/i.exec(row.code.trim());
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `CG-${String(maxNum + 1).padStart(3, "0")}`;
}

export async function insertEmployee(input: {
  employeeCode: string;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  managerId: string;
  avatarInitials: string;
  demoPasscode: string;
  joinedAt?: Date;
}): Promise<User> {
  const [created] = await db
    .insert(users)
    .values({
      employeeCode: input.employeeCode,
      name: input.name,
      email: input.email.toLowerCase(),
      role: "employee",
      department: input.department,
      jobTitle: input.jobTitle,
      managerId: input.managerId,
      avatarInitials: input.avatarInitials,
      demoPasscode: input.demoPasscode,
      ...(input.joinedAt ? { joinedAt: input.joinedAt } : {}),
    })
    .returning();
  return created;
}

export async function listAllUsers(): Promise<User[]> {
  return db.select().from(users);
}

export async function listEmployees(): Promise<User[]> {
  return db
    .select()
    .from(users)
    .where(eq(users.role, "employee"))
    .orderBy(users.department, users.name);
}

/* ------------------------------------------------------------------ */
/* Reviews                                                            */
/* ------------------------------------------------------------------ */

export async function getLatestReviewMonth(): Promise<string | null> {
  const rows = await db.select({ value: max(reviews.reviewMonth) }).from(reviews);
  return rows[0]?.value ?? null;
}

async function joinedReviewRows(whereClause?: ReturnType<typeof and>) {
  const employeeAlias = alias(users, "employee_user");
  const managerAlias = alias(users, "manager_user");
  const base = db
    .select({
      review: reviews,
      employeeName: employeeAlias.name,
      employeeCode: employeeAlias.employeeCode,
      managerName: managerAlias.name,
    })
    .from(reviews)
    .innerJoin(employeeAlias, eq(reviews.employeeId, employeeAlias.id))
    .innerJoin(managerAlias, eq(reviews.managerId, managerAlias.id));
  const rows = whereClause ? await base.where(whereClause) : await base;
  return rows.map((r) =>
    toReviewDTO(r.review, {
      employeeName: r.employeeName,
      employeeCode: r.employeeCode,
      managerName: r.managerName,
    }),
  );
}

export async function listReviews(filters?: {
  employeeId?: string;
  month?: string;
}): Promise<ReviewDTO[]> {
  const conditions = [];
  if (filters?.employeeId) conditions.push(eq(reviews.employeeId, filters.employeeId));
  if (filters?.month) conditions.push(eq(reviews.reviewMonth, filters.month));
  const rows = await joinedReviewRows(
    conditions.length > 0 ? and(...conditions) : undefined,
  );
  return rows.sort(
    (a, b) =>
      b.reviewMonth.localeCompare(a.reviewMonth) ||
      b.createdAt.localeCompare(a.createdAt),
  );
}

export async function getReviewsForMonths(months: string[]): Promise<ReviewDTO[]> {
  if (months.length === 0) return [];
  const rows = await joinedReviewRows(inArray(reviews.reviewMonth, months));
  return rows.sort(
    (a, b) =>
      a.reviewMonth.localeCompare(b.reviewMonth) ||
      b.createdAt.localeCompare(a.createdAt),
  );
}

export async function getReviewById(id: string): Promise<ReviewDTO | null> {
  const rows = await joinedReviewRows(eq(reviews.id, id));
  return rows[0] ?? null;
}

export async function getEmployeeReviews(employeeId: string): Promise<ReviewDTO[]> {
  return listReviews({ employeeId });
}

/** Up to `limit` reviews strictly before `month`, newest first (AI context). */
export async function getLastReviewsBefore(
  employeeId: string,
  month: string,
  limit = 3,
): Promise<ReviewDTO[]> {
  const employeeAlias = alias(users, "employee_user");
  const managerAlias = alias(users, "manager_user");
  const rows = await db
    .select({
      review: reviews,
      employeeName: employeeAlias.name,
      employeeCode: employeeAlias.employeeCode,
      managerName: managerAlias.name,
    })
    .from(reviews)
    .innerJoin(employeeAlias, eq(reviews.employeeId, employeeAlias.id))
    .innerJoin(managerAlias, eq(reviews.managerId, managerAlias.id))
    .where(
      and(
        eq(reviews.employeeId, employeeId),
        lt(reviews.reviewMonth, month),
      ),
    )
    .orderBy(desc(reviews.reviewMonth))
    .limit(limit);
  return rows.map((r) =>
    toReviewDTO(r.review, {
      employeeName: r.employeeName,
      employeeCode: r.employeeCode,
      managerName: r.managerName,
    }),
  );
}

export async function countReviewsForMonth(month: string): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(reviews)
    .where(eq(reviews.reviewMonth, month));
  return rows[0]?.value ?? 0;
}

export async function countReviewsForEmployee(employeeId: string): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(reviews)
    .where(eq(reviews.employeeId, employeeId));
  return rows[0]?.value ?? 0;
}

/* ------------------------------------------------------------------ */
/* Roster (manager monthly workspace)                                 */
/* ------------------------------------------------------------------ */

export type RosterFilters = {
  department?: string;
  search?: string;
  status?: "reviewed" | "pending";
};

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return round2(values.reduce((s, v) => s + v, 0) / values.length);
}

export async function getEmployeeRoster(
  month: string,
  filters: RosterFilters = {},
): Promise<RosterResult> {
  const employees = await listEmployees();
  const windowMonths = [
    addMonths(month, -3),
    addMonths(month, -2),
    addMonths(month, -1),
    month,
  ];
  const windowReviews = await getReviewsForMonths(windowMonths);
  const prev = addMonths(month, -1);

  const byEmployeeMonth = new Map<string, ReviewDTO>();
  for (const r of windowReviews) {
    byEmployeeMonth.set(`${r.employeeId}:${r.reviewMonth}`, r);
  }

  const allItems: EmployeeListItemDTO[] = employees.map((emp) => {
    const current = byEmployeeMonth.get(`${emp.id}:${month}`) ?? null;
    const previous = byEmployeeMonth.get(`${emp.id}:${prev}`) ?? null;
    const trailingValues = [addMonths(month, -1), addMonths(month, -2), addMonths(month, -3)]
      .map((m) => byEmployeeMonth.get(`${emp.id}:${m}`))
      .filter((r): r is ReviewDTO => Boolean(r))
      .map((r) => r.overallScore);

    return {
      ...toEmployeeDTO(emp),
      currentReview: current,
      previousOverallScore: previous ? previous.overallScore : null,
      delta:
        current && previous
          ? round2(current.overallScore - previous.overallScore)
          : null,
      trailing3Avg: average(trailingValues),
      status: current ? ("reviewed" as const) : ("pending" as const),
    };
  });

  const reviewed = allItems.filter((i) => i.status === "reviewed");
  const summary: RosterSummary = {
    totalEmployees: allItems.length,
    reviewedCount: reviewed.length,
    pendingCount: allItems.length - reviewed.length,
    teamAverage: average(reviewed.map((i) => i.currentReview!.overallScore)),
  };

  const needle = filters.search?.trim().toLowerCase();
  const filtered = allItems.filter((item) => {
    if (
      filters.department &&
      filters.department !== "all" &&
      item.department !== filters.department
    ) {
      return false;
    }
    if (filters.status && item.status !== filters.status) return false;
    if (needle) {
      const haystack =
        `${item.name} ${item.email} ${item.employeeCode}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  return { month, summary, employees: filtered };
}

/* ------------------------------------------------------------------ */
/* Employee detail                                                    */
/* ------------------------------------------------------------------ */

export async function getEmployeeDetail(
  employeeId: string,
): Promise<EmployeeDetailResult | null> {
  const user = await getUserById(employeeId);
  if (!user) return null;
  const employeeReviews = await getEmployeeReviews(employeeId);
  const averages: EmployeeAverages = {
    outputQualityAvg: average(employeeReviews.map((r) => r.outputQuality)),
    attendanceAvg: average(employeeReviews.map((r) => r.attendance)),
    teamworkAvg: average(employeeReviews.map((r) => r.teamwork)),
    overallAvg: average(employeeReviews.map((r) => r.overallScore)),
  };
  return { employee: toEmployeeDTO(user), averages, reviews: employeeReviews };
}

/* ------------------------------------------------------------------ */
/* Team analytics                                                     */
/* ------------------------------------------------------------------ */

export async function getTeamAnalytics(
  month: string,
  monthsCount = 6,
): Promise<TeamAnalyticsResult> {
  const clamped = Math.min(12, Math.max(1, monthsCount));
  const trendMonths = lastNMonths(month, clamped);
  const prev = previousMonth(month);
  const fetchMonths = [prev, ...trendMonths];
  const [employees, fetched] = await Promise.all([
    listEmployees(),
    getReviewsForMonths(fetchMonths),
  ]);
  const employeeById = new Map(employees.map((e) => [e.id, toEmployeeDTO(e)]));

  const byMonth = new Map<string, ReviewDTO[]>();
  for (const m of fetchMonths) byMonth.set(m, []);
  for (const r of fetched) byMonth.get(r.reviewMonth)?.push(r);

  const monthlyTrend: MonthlyTrendPoint[] = trendMonths.map((m) => {
    const rows = byMonth.get(m) ?? [];
    return {
      reviewMonth: m,
      avgOutputQuality: average(rows.map((r) => r.outputQuality)),
      avgAttendance: average(rows.map((r) => r.attendance)),
      avgTeamwork: average(rows.map((r) => r.teamwork)),
      avgOverall: average(rows.map((r) => r.overallScore)),
      reviewCount: rows.length,
    };
  });

  const monthRows = byMonth.get(month) ?? [];
  const prevByEmployee = new Map(
    (byMonth.get(prev) ?? []).map((r) => [r.employeeId, r]),
  );

  const departments = [...new Set(employees.map((e) => e.department))].sort();
  const departmentBreakdown: DepartmentBreakdownItem[] = departments.map((dept) => {
    const deptEmployees = employees.filter((e) => e.department === dept);
    const deptReviews = monthRows.filter(
      (r) => employeeById.get(r.employeeId)?.department === dept,
    );
    return {
      department: dept,
      employeeCount: deptEmployees.length,
      reviewedCount: deptReviews.length,
      avgOutputQuality: average(deptReviews.map((r) => r.outputQuality)),
      avgAttendance: average(deptReviews.map((r) => r.attendance)),
      avgTeamwork: average(deptReviews.map((r) => r.teamwork)),
      avgOverall: average(deptReviews.map((r) => r.overallScore)),
    };
  });

  const attentionQueue: AttentionItem[] = [];
  const topPerformers: TopPerformerItem[] = [];
  for (const review of monthRows) {
    const employee = employeeById.get(review.employeeId);
    if (!employee) continue;
    const previous = prevByEmployee.get(review.employeeId) ?? null;
    const delta = previous
      ? round2(review.overallScore - previous.overallScore)
      : null;

    const reasons: string[] = [];
    if (review.overallScore < 3.2) {
      reasons.push(`Overall ${review.overallScore.toFixed(2)} is below the 3.2 watch line`);
    }
    if (delta !== null && delta <= -0.5) {
      reasons.push(
        `Overall dropped ${Math.abs(delta).toFixed(2)} from ${previous!.overallScore.toFixed(2)} last month`,
      );
    }
    if (reasons.length > 0) {
      attentionQueue.push({
        employee,
        currentReview: review,
        previousOverallScore: previous ? previous.overallScore : null,
        delta,
        reason: reasons.join("; "),
        employeeId: employee.id,
        employeeName: employee.name,
        department: employee.department,
        overallScore: review.overallScore,
      });
    }
    if (review.overallScore >= 4.5) {
      topPerformers.push({
        employee,
        currentReview: review,
        employeeId: employee.id,
        employeeName: employee.name,
        department: employee.department,
        overallScore: review.overallScore,
      });
    }
  }
  attentionQueue.sort((a, b) => a.currentReview.overallScore - b.currentReview.overallScore);
  topPerformers.sort((a, b) => b.currentReview.overallScore - a.currentReview.overallScore);

  return { month, monthlyTrend, departmentBreakdown, attentionQueue, topPerformers };
}
