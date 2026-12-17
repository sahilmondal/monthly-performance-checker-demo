# 03 — Dummy Auth System, `proxy.ts` Routing & Next.js API Routes

## 1. Dummy Auth Architecture (Role-Separated, Zero Friction)

Per the assignment ("*Simple login — Hardcoded users are fine, no auth system needed*") and user requirements ("*separate auth screens, currently no need to create an auth system, implement a dummy one*"):

- **How it works:**
  1. **No real password hashing or OAuth provider required.** Users exist in the `users` table in Supabase (seeded with a simple shared demo passcode `crystal2026` + email/employee code).
  2. **Session Cookie:** Upon login (`POST /api/auth/login`), the server sets an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie named `cp_session` containing an HMAC-SHA256 signed JSON payload (using `SESSION_SECRET` env var with a safe dev fallback):
     ```ts
     export type SessionPayload = {
       userId: string;
       role: "manager" | "employee";
       name: string;
       email: string;
       department: string;
       avatarInitials: string;
       exp: number;
     };
     ```
  3. **Auth Modes Supported on Login Screens:**
     - **1-Click Demo Sign-In:** Manager screen offers instant login as *Priya Sharma*; Employee screen lets you pick any of the 20 seeded employees (filtered by search/department, highlighting featured arcs like *Arjun Mehta* or *Neha Verma*) and click **Continue as [Name]**.
     - **Credential Form:** Standard Email + Passcode inputs (`priya.sharma@crystalgroup.in` / `crystal2026` or any employee email / `crystal2026`), validated against `users` in Postgres so it feels like a genuine auth flow.

---

## 2. Next.js 16 `proxy.ts` Route Protection

> **Next.js 16 Convention Check:** In `next@16.5.3` (`node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`), `middleware.ts` is deprecated and replaced by **`proxy.ts`** exporting `export function proxy(request: NextRequest)`.

### Behavior of `proxy.ts`
- **Matcher:** `['/manager/:path*', '/employee/:path*', '/dashboard/:path*', '/login/:path*']`
- **Unauthenticated requests to `/manager/*` or `/employee/*`:** Redirect to `/login/manager` or `/login/employee` respectively.
- **Role mismatch:**
  - If `role === "employee"` visits `/manager/*`, redirect to `/employee`.
  - If `role === "manager"` visits `/employee/*`, redirect to `/manager`.
- **Legacy `/dashboard`:** Redirect to `/manager` or `/employee` if signed in, else `/login`.
- **Already authenticated visiting `/login*`:** Allow `?switch=1` query param to switch accounts cleanly; otherwise optionally redirect or show an active-session banner with "Continue to Dashboard" / "Switch Account". (Showing an active-session banner or allowing instant persona switch makes evaluator testing effortless!)

### `cacheComponents: true` & Server Component Auth Helper (`lib/auth/session.ts`)
- `getSession()` reads `await cookies()` (Next.js 16 async `cookies()` API) and verifies the HMAC signature.
- **CRITICAL Next.js 16 Rule:** Because `cookies()` is dynamic request data and `next.config.ts` has `cacheComponents: true`, any Server Component reading `getSession()` or fetching live uncached Postgres rows MUST render inside a `<Suspense>` boundary! Plan a clean `DashboardShell` + `<Suspense fallback={<DashboardSkeleton />}>` pattern on `/manager/*` and `/employee/*` so `next build` passes with zero `Uncached data was accessed outside of <Suspense>` errors.

---

## 3. Next.js API Routes Specification (`app/api/**`)

All endpoints validate inputs with `zod`, return consistent JSON envelopes (`{ data }` on success, `{ error: { code, message, details? } }` on failure), and enforce role checks (`401` if unauthenticated, `403` if wrong role).

### A. Auth Endpoints

#### `POST /api/auth/login`
- **Body (discriminated union):**
  - Mode 1 (`persona`): `{ mode: "persona", userId: string, expectedRole?: "manager" | "employee" }`
  - Mode 2 (`credentials`): `{ mode: "credentials", email: string, passcode: string, expectedRole: "manager" | "employee" }`
- **Behavior:** Queries `users`, verifies `role === expectedRole` (if provided) and `demoPasscode` (for credentials mode), sets `cp_session` cookie, returns `{ data: { user, redirectTo: user.role === "manager" ? "/manager" : "/employee" } }`.

#### `POST /api/auth/logout`
- Clears `cp_session` cookie, returns `{ data: { ok: true } }`.

#### `GET /api/auth/me`
- Reads `getSession()`. Returns `{ data: { user: session } }` or `401`.

#### `GET /api/auth/demo-users`
- Publicly returns non-sensitive demo persona list (`id`, `name`, `email`, `role`, `department`, `jobTitle`, `avatarInitials`, `employeeCode`) for the `/login/manager` and `/login/employee` picker UI—**never returns `demoPasscode`**.

---

### B. Employee & Directory Endpoints

#### `GET /api/employees?month=YYYY-MM&department=&search=&status=`
- **Auth:** Manager only (`403` for employee).
- **Behavior:** Fetches all 20 employees (`role = 'employee'`), left-joins `reviews` for the requested `month` (default: current month `YYYY-MM`), plus computes each employee's **previous month overall score** and **trailing 3-month average**.
- **Response:**
  ```ts
  {
    data: {
      month: "2026-12",
      summary: { totalEmployees: 20, reviewedCount: 14, pendingCount: 6, teamAverage: 4.18 },
      employees: Array<{
        id: string;
        employeeCode: string;
        name: string;
        email: string;
        department: string;
        jobTitle: string;
        avatarInitials: string;
        currentReview: ReviewDTO | null;
        previousOverallScore: number | null;
        delta: number | null;
      }>
    }
  }
  ```

#### `GET /api/employees/[id]`
- **Auth:** Manager OR the employee whose `session.userId === id`.
- **Behavior:** Returns employee profile + full descending chronological list of `reviews` + computed dimension averages (`outputQualityAvg`, `attendanceAvg`, `teamworkAvg`, `overallAvg`).

---

### C. Reviews Endpoints

#### `GET /api/reviews?employeeId=&month=`
- **Auth:**
  - If `employee`: forced filter `employeeId = session.userId` (cannot read peers' reviews).
  - If `manager`: can filter by `employeeId`, `month`, or fetch all.
- **Response:** Ordered by `reviewMonth DESC, createdAt DESC`, joined with employee and manager display fields.

#### `POST /api/reviews`
- **Auth:** Manager only.
- **Body Schema (`zod`):**
  ```ts
  const createReviewSchema = z.object({
    employeeId: z.string().uuid(),
    reviewMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    outputQuality: z.number().int().min(1).max(5),
    attendance: z.number().int().min(1).max(5),
    teamwork: z.number().int().min(1).max(5),
    comment: z.string().trim().min(10, "Please write at least 10 characters of feedback.").max(2000),
    aiAssisted: z.boolean().optional().default(false),
  });
  ```
- **Behavior:**
  - Verifies target user exists and has `role === 'employee'`.
  - Computes `overallScore = Number(((outputQuality + attendance + teamwork) / 3).toFixed(2))`.
  - Performs an atomic **upsert** (`onConflictDoUpdate` on `(employeeId, reviewMonth)`) so managers can either submit a new review or refine an existing month's review seamlessly without duplicate-row errors.
  - Invalidates / deletes stale `ai_insights` rows (or marks stale via `sourceReviewCount`) for that employee & month if desired, and calls `revalidateTag` if using Next.js cache tags.
- **Returns:** `201 Created` (or `200 OK` on update) with `{ data: { review, isUpdate } }`.

#### `PATCH /api/reviews/[id]`
- **Auth:** Manager only.
- **Body:** Partial `{ outputQuality, attendance, teamwork, comment, aiAssisted }`. Recomputes `overallScore` and updates `updatedAt`.

---

### D. Team Analytics Endpoint

#### `GET /api/analytics/team?month=YYYY-MM&months=6`
- **Auth:** Manager only.
- **Returns:**
  - `monthlyTrend`: Last 6 months (`reviewMonth`, `avgOutputQuality`, `avgAttendance`, `avgTeamwork`, `avgOverall`, `reviewCount`).
  - `departmentBreakdown`: Per-department average scores & completion counts for the selected `month`.
  - `attentionQueue`: Employees in the selected month with `overallScore < 3.2` OR a month-over-month drop `<= -0.5`.
  - `topPerformers`: Employees with `overallScore >= 4.5`.

---

## 4. Validation, Error Handling & Data Integrity

- Create `lib/validators/reviews.ts`, `lib/validators/auth.ts`, `lib/validators/ai.ts` shared between client forms and API routes.
- Create `lib/api/response.ts` with helpers `ok(data, status)`, `fail(code, message, status, details)` and `requireRole(role)`.
- Handle `zod` errors cleanly as HTTP `400` with field-level messages displayed inline in forms.
