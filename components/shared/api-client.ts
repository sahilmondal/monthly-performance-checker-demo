/**
 * Frontend API client + tolerant normalizers for the Crystal People API.
 * Envelopes follow docs/plans/03 + 04: `{ data }` on success,
 * `{ error: { code, message, details? } }` on failure.
 * Normalizers accept minor key variations so the UI stays resilient
 * while the backend settles.
 */

export type SessionUserLite = {
  userId: string;
  role: "manager" | "employee";
  name: string;
  email: string;
  department: string;
  jobTitle?: string;
  avatarInitials: string;
  exp?: number;
};

export type ReviewDTO = {
  id: string;
  employeeId: string;
  managerId?: string;
  reviewMonth: string;
  outputQuality: number;
  attendance: number;
  teamwork: number;
  overallScore: number;
  comment: string;
  aiAssisted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  employeeName?: string;
  managerName?: string;
};

export type EmployeeListItem = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  avatarInitials: string;
  joinedAt?: string;
  currentReview: ReviewDTO | null;
  previousOverallScore: number | null;
  delta: number | null;
};

export type EmployeesListData = {
  month: string;
  summary: {
    totalEmployees: number;
    reviewedCount: number;
    pendingCount: number;
    teamAverage: number | null;
  };
  employees: EmployeeListItem[];
};

export type EmployeeProfile = {
  id: string;
  employeeCode?: string;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  avatarInitials: string;
  role?: string;
  joinedAt?: string;
};

export type EmployeeDetailData = {
  employee: EmployeeProfile;
  reviews: ReviewDTO[];
  averages: {
    outputQualityAvg: number | null;
    attendanceAvg: number | null;
    teamworkAvg: number | null;
    overallAvg: number | null;
  };
};

export type MonthlyTrendPoint = {
  reviewMonth: string;
  avgOutputQuality: number | null;
  avgAttendance: number | null;
  avgTeamwork: number | null;
  avgOverall: number | null;
  reviewCount: number;
};

export type DepartmentBreakdown = {
  department: string;
  avgOutputQuality: number | null;
  avgAttendance: number | null;
  avgTeamwork: number | null;
  avgOverall: number | null;
  reviewCount: number;
  employeeCount?: number;
};

export type AttentionItem = {
  employeeId: string;
  employeeName: string;
  department?: string;
  overallScore: number | null;
  delta: number | null;
  reason?: string;
};

export type TopPerformerItem = {
  employeeId: string;
  employeeName: string;
  department?: string;
  overallScore: number | null;
};

export type TeamAnalyticsData = {
  month: string;
  monthlyTrend: MonthlyTrendPoint[];
  departmentBreakdown: DepartmentBreakdown[];
  attentionQueue: AttentionItem[];
  topPerformers: TopPerformerItem[];
};

export type DemoUser = {
  id: string;
  name: string;
  email: string;
  role: "manager" | "employee";
  department: string;
  jobTitle: string;
  avatarInitials: string;
  employeeCode?: string;
};

export type TeamPulseInsight = {
  headline: string;
  strongestDimension: "outputQuality" | "attendance" | "teamwork";
  watchDimension: "outputQuality" | "attendance" | "teamwork";
  priorityFollowUps: Array<{
    employeeId: string;
    employeeName: string;
    department: string;
    reason: string;
    suggestedTalkingPoint: string;
  }>;
  teamWin: string;
  recommendedAction: string;
};

export type EmployeeGrowthBrief = {
  trajectoryLabel: "Rising" | "Steady High" | "Recovering" | "Needs Focus";
  summary: string;
  consistentStrengths: string[];
  primaryFocusArea: string;
  microGoals: Array<{
    title: string;
    dimension: "Output Quality" | "Attendance" | "Teamwork";
    actionStep: string;
  }>;
};

export type ReviewAssistDraft = {
  suggestedComment: string;
  tone: "commendation" | "balanced" | "coaching";
  keyPointsIncluded: string[];
  source: "gemini" | "fallback";
};

export type ReviewAssistAlign = {
  aligned: boolean;
  confidence: "high" | "medium" | "low";
  warning: string | null;
  suggestedAddition: string | null;
  source: "gemini" | "fallback";
};

/* ---------------- fetch helpers ---------------- */

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;
  constructor(message: string, code = "error", status = 500, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

type Envelope<T> = { data?: T; error?: { code?: string; message?: string; details?: unknown } };

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  let body: Envelope<T> & Record<string, unknown> = {};
  try {
    body = (await res.json()) as Envelope<T> & Record<string, unknown>;
  } catch {
    body = {};
  }
  if (!res.ok || body.error) {
    const err = body.error;
    throw new ApiError(
      err?.message ?? `Request failed (${res.status})`,
      err?.code ?? "request_failed",
      res.status,
      err?.details,
    );
  }
  // Prefer enveloped `data`; fall back to the raw body for resilience.
  return (body.data ?? body) as T;
}

export function postJson<T>(url: string, payload: unknown): Promise<T> {
  return fetchJson<T>(url, { method: "POST", body: JSON.stringify(payload) });
}

/* ---------------- normalizers ---------------- */

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

function pick(obj: Record<string, unknown>, ...keys: string[]): unknown {
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  return undefined;
}

export function normalizeReview(raw: unknown): ReviewDTO | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const oq = num(pick(r, "outputQuality", "output_quality"));
  const at = num(pick(r, "attendance"));
  const tw = num(pick(r, "teamwork"));
  const overall = num(pick(r, "overallScore", "overall_score", "overall"));
  return {
    id: String(pick(r, "id") ?? ""),
    employeeId: String(pick(r, "employeeId", "employee_id") ?? ""),
    managerId: pick(r, "managerId", "manager_id") ? String(pick(r, "managerId", "manager_id")) : undefined,
    reviewMonth: String(pick(r, "reviewMonth", "review_month", "month") ?? ""),
    outputQuality: oq ?? 0,
    attendance: at ?? 0,
    teamwork: tw ?? 0,
    overallScore: overall ?? (oq !== null && at !== null && tw !== null ? (oq + at + tw) / 3 : 0),
    comment: String(pick(r, "comment", "feedback") ?? ""),
    aiAssisted: Boolean(pick(r, "aiAssisted", "ai_assisted")),
    createdAt: pick(r, "createdAt", "created_at") ? String(pick(r, "createdAt", "created_at")) : undefined,
    updatedAt: pick(r, "updatedAt", "updated_at") ? String(pick(r, "updatedAt", "updated_at")) : undefined,
    employeeName: pick(r, "employeeName", "employee_name") ? String(pick(r, "employeeName", "employee_name")) : undefined,
    managerName: pick(r, "managerName", "manager_name") ? String(pick(r, "managerName", "manager_name")) : undefined,
  };
}

export function normalizeEmployeesList(data: unknown): EmployeesListData {
  const d = (data ?? {}) as Record<string, unknown>;
  const list = (Array.isArray(d.employees) ? d.employees : []) as Array<Record<string, unknown>>;
  const summary = (d.summary ?? {}) as Record<string, unknown>;
  const employees: EmployeeListItem[] = list.map((e) => {
    const review = normalizeReview(pick(e, "currentReview", "current_review", "review"));
    const prev = num(pick(e, "previousOverallScore", "previousScore"));
    const overall = review?.overallScore ?? null;
    const deltaRaw = num(pick(e, "delta", "deltaVsPrevious"));
    return {
      id: String(pick(e, "id") ?? ""),
      employeeCode: String(pick(e, "employeeCode", "employee_code", "code") ?? ""),
      name: String(pick(e, "name", "fullName") ?? "Team member"),
      email: String(pick(e, "email") ?? ""),
      department: String(pick(e, "department") ?? ""),
      jobTitle: String(pick(e, "jobTitle", "job_title", "title") ?? ""),
      avatarInitials: String(pick(e, "avatarInitials", "initials") ?? initials(String(pick(e, "name") ?? ""))),
      joinedAt: pick(e, "joinedAt", "joined_at") ? String(pick(e, "joinedAt", "joined_at")) : undefined,
      currentReview: review && review.id === "" && overall === null ? null : review,
      previousOverallScore: prev,
      delta: deltaRaw ?? (prev !== null && overall !== null ? overall - prev : null),
    };
  });
  const reviewedCount = num(pick(summary, "reviewedCount", "completedCount")) ?? employees.filter((e) => e.currentReview).length;
  const teamAverage =
    num(pick(summary, "teamAverage", "averageScore")) ??
    avg(employees.map((e) => e.currentReview?.overallScore).filter((v): v is number => v != null));
  return {
    month: String(pick(d, "month") ?? currentMonth()),
    summary: {
      totalEmployees: num(pick(summary, "totalEmployees", "total")) ?? employees.length,
      reviewedCount,
      pendingCount:
        num(pick(summary, "pendingCount")) ?? Math.max(0, employees.length - reviewedCount),
      teamAverage,
    },
    employees,
  };
}

export function normalizeEmployeeDetail(data: unknown): EmployeeDetailData {
  const d = (data ?? {}) as Record<string, unknown>;
  const empRaw = (pick(d, "employee", "profile", "user") ?? d) as Record<string, unknown>;
  const reviewsRaw = (pick(d, "reviews", "reviewHistory", "history") ?? []) as unknown[];
  const reviews = reviewsRaw.map(normalizeReview).filter((r): r is ReviewDTO => r !== null);
  const avgs = (pick(d, "averages", "dimensionAverages", "averagesSummary") ?? {}) as Record<string, unknown>;
  const avgOf = (key: string, field: keyof ReviewDTO) =>
    num(avgs[key]) ?? avg(reviews.map((r) => r[field] as number));
  return {
    employee: {
      id: String(pick(empRaw, "id") ?? pick(d, "employeeId") ?? ""),
      employeeCode: pick(empRaw, "employeeCode", "employee_code") ? String(pick(empRaw, "employeeCode", "employee_code")) : undefined,
      name: String(pick(empRaw, "name", "fullName") ?? "Team member"),
      email: String(pick(empRaw, "email") ?? ""),
      department: String(pick(empRaw, "department") ?? ""),
      jobTitle: String(pick(empRaw, "jobTitle", "job_title", "title") ?? ""),
      avatarInitials: String(pick(empRaw, "avatarInitials", "initials") ?? initials(String(pick(empRaw, "name") ?? ""))),
      role: pick(empRaw, "role") ? String(pick(empRaw, "role")) : undefined,
      joinedAt: pick(empRaw, "joinedAt", "joined_at") ? String(pick(empRaw, "joinedAt", "joined_at")) : undefined,
    },
    reviews,
    averages: {
      outputQualityAvg: avgOf("outputQualityAvg", "outputQuality"),
      attendanceAvg: avgOf("attendanceAvg", "attendance"),
      teamworkAvg: avgOf("teamworkAvg", "teamwork"),
      overallAvg: num(avgs["overallAvg"]) ?? avg(reviews.map((r) => r.overallScore)),
    },
  };
}

export function normalizeReviewsList(data: unknown): ReviewDTO[] {
  if (Array.isArray(data)) return data.map(normalizeReview).filter((r): r is ReviewDTO => r !== null);
  const d = (data ?? {}) as Record<string, unknown>;
  const list = (pick(d, "reviews", "items", "data") ?? []) as unknown[];
  return (Array.isArray(list) ? list : []).map(normalizeReview).filter((r): r is ReviewDTO => r !== null);
}

export function normalizeAnalytics(data: unknown): TeamAnalyticsData {
  const d = (data ?? {}) as Record<string, unknown>;
  const trend = ((pick(d, "monthlyTrend", "trend") ?? []) as Array<Record<string, unknown>>).map((p) => ({
    reviewMonth: String(pick(p, "reviewMonth", "month") ?? ""),
    avgOutputQuality: num(pick(p, "avgOutputQuality", "outputQualityAverage", "outputQuality")),
    avgAttendance: num(pick(p, "avgAttendance", "attendanceAverage", "attendance")),
    avgTeamwork: num(pick(p, "avgTeamwork", "avgTeamWork", "teamworkAverage", "teamwork")),
    avgOverall: num(pick(p, "avgOverall", "overallAverage", "averageScore", "overallScore")),
    reviewCount: num(pick(p, "reviewCount", "count")) ?? 0,
  }));
  const depts = ((pick(d, "departmentBreakdown", "departments", "byDepartment") ?? []) as Array<Record<string, unknown>>).map((p) => ({
    department: String(pick(p, "department", "name") ?? "—"),
    avgOutputQuality: num(pick(p, "avgOutputQuality", "outputQuality")),
    avgAttendance: num(pick(p, "avgAttendance", "attendance")),
    avgTeamwork: num(pick(p, "avgTeamwork", "avgTeamWork", "teamwork")),
    avgOverall: num(pick(p, "avgOverall", "overallAverage", "averageScore", "overallScore")),
    reviewCount: num(pick(p, "reviewCount", "reviewedCount", "count")) ?? 0,
    employeeCount: num(pick(p, "employeeCount", "totalEmployees")) ?? undefined,
  }));
  const person = (p: Record<string, unknown>) => ({
    employeeId: String(pick(p, "employeeId", "employee_id", "id") ?? ""),
    employeeName: String(pick(p, "employeeName", "employee_name", "name") ?? "Team member"),
    department: pick(p, "department") ? String(pick(p, "department")) : undefined,
    overallScore: num(pick(p, "overallScore", "overall_score", "score", "avgOverall")),
    delta: num(pick(p, "delta", "deltaVsPrevious")),
    reason: pick(p, "reason") ? String(pick(p, "reason")) : undefined,
  });
  return {
    month: String(pick(d, "month") ?? currentMonth()),
    monthlyTrend: trend,
    departmentBreakdown: depts,
    attentionQueue: ((pick(d, "attentionQueue", "attention", "flagged") ?? []) as Array<Record<string, unknown>>).map(person),
    topPerformers: ((pick(d, "topPerformers", "top") ?? []) as Array<Record<string, unknown>>).map(person),
  };
}

/* ---------------- small utilities ---------------- */

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function avg(values: number[]): number | null {
  const clean = values.filter((v) => Number.isFinite(v));
  if (!clean.length) return null;
  return clean.reduce((a, b) => a + b, 0) / clean.length;
}

export function fmtScore(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return v.toFixed(digits);
}

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function monthShort(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

/** Last `count` months ending at `end` (inclusive), ascending. */
export function monthOptions(count = 8, end = currentMonth()): string[] {
  const [y, m] = end.split("-").map(Number);
  const base = new Date(y, (m ?? 1) - 1, 1);
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

export function shiftMonths(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, (m ?? 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function formatTimestamp(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) +
    " · " +
    d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export const DEPARTMENTS = [
  "Cold Chain Ops",
  "Fleet & Dispatch",
  "Quality & Compliance",
  "Refrigeration Eng",
  "Warehouse & Inventory",
] as const;

export const DIMENSION_LABELS = {
  outputQuality: "Output Quality",
  attendance: "Attendance",
  teamwork: "Teamwork",
} as const;

export function normalizeDemoUsers(data: unknown): DemoUser[] {
  const record = (data ?? {}) as Record<string, unknown>;
  const candidates: unknown[] = [record.users, record.demoUsers, record.personas, record.employees];
  const found = candidates.find((c) => Array.isArray(c));
  const list: unknown[] = Array.isArray(data) ? data : Array.isArray(found) ? found : [];
  if (!Array.isArray(list)) return [];
  return list
    .map((u) => {
      const r = (u ?? {}) as Record<string, unknown>;
      const name = String(pick(r, "name", "fullName") ?? "");
      return {
        id: String(pick(r, "id") ?? ""),
        name,
        email: String(pick(r, "email") ?? ""),
        role: (pick(r, "role") === "manager" ? "manager" : "employee") as "manager" | "employee",
        department: String(pick(r, "department") ?? ""),
        jobTitle: String(pick(r, "jobTitle", "job_title", "title") ?? ""),
        avatarInitials: String(pick(r, "avatarInitials", "initials") ?? initials(name)),
        employeeCode: pick(r, "employeeCode", "employee_code", "code")
          ? String(pick(r, "employeeCode", "employee_code", "code"))
          : undefined,
      } satisfies DemoUser;
    })
    .filter((u) => u.id && u.name);
}

export type LoginResult = {
  user?: SessionUserLite & { userId?: string };
  redirectTo?: string;
};

export function loginRedirect(result: LoginResult | null | undefined, role: "manager" | "employee"): string {
  if (result?.redirectTo) return result.redirectTo;
  return role === "manager" ? "/manager" : "/employee";
}
