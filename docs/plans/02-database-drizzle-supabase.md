# 02 — Database Schema (Drizzle ORM + Supabase Postgres) & Seeding

## 1. Architecture Decisions

- **Database:** Supabase Managed Postgres (`DATABASE_URL` in `.env`).
- **ORM:** Drizzle ORM (`drizzle-orm` + `postgres` driver + `drizzle-kit` for schema push/migrations).
- **Server-Only Access:** All database access runs exclusively inside Next.js Server Components, Server Actions, and API Route Handlers (`app/api/**`) via `import "server-only"`.
- **Supabase Connection Pooling Rule:**
  Per `.agents/skills/supabase-postgres-best-practices/references/conn-pooling.md` and `conn-prepared-statements.md`:
  - When connecting through Supabase's **Transaction Pooler (port `6543`)**, set `{ prepare: false }` in `postgres(connectionString, { prepare: false })` to avoid prepared statement collisions across pooled connections.
  - Reuse a global singleton `db` instance in development (`globalThis.__db`) so Next.js hot reload does not exhaust Postgres connection limits.

---

## 2. Drizzle Schema (`db/schema.ts`)

### Enums
```ts
export const userRoleEnum = pgEnum("user_role", ["manager", "employee"]);
export const insightScopeEnum = pgEnum("insight_scope", ["team_pulse", "employee_growth"]);
```

### Table 1: `users`
Stores both the manager(s) and the **20 Crystal Group employees**.

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | `defaultRandom().primaryKey()` |
| `employeeCode` | `text` | `notNull().unique()` — e.g. `CG-001` .. `CG-020`, `CG-MGR-01` |
| `name` | `text` | `notNull()` |
| `email` | `text` | `notNull().unique()` — e.g. `arjun.mehta@crystalgroup.in` |
| `role` | `userRoleEnum` | `notNull().default("employee")` |
| `department` | `text` | `notNull()` — e.g. `Cold Chain Ops`, `Fleet & Dispatch`, `Quality & Compliance`, `Refrigeration Eng`, `Warehouse & Inventory` |
| `jobTitle` | `text` | `notNull()` |
| `managerId` | `uuid` | Nullable self-reference to manager's `users.id` |
| `avatarInitials` | `text` | `notNull()` |
| `demoPasscode` | `text` | `notNull()` — Simple dummy passcode for the login form (e.g. `"crystal2026"`), clearly surfaced in demo UI |
| `joinedAt` | `timestamp with time zone` | `defaultNow().notNull()` |
| `createdAt` | `timestamp with time zone` | `defaultNow().notNull()` |

**Indexes on `users`:**
- `users_role_idx` on `(role)`
- `users_department_idx` on `(department)`

---

### Table 2: `reviews`
Directly satisfies the assignment specification: *"One row per monthly review: score, comment, employee, timestamp"*, expanded cleanly with the 3 required scoring dimensions (`1–5`).

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | `defaultRandom().primaryKey()` |
| `employeeId` | `uuid` | `notNull().references(() => users.id, { onDelete: "cascade" })` |
| `managerId` | `uuid` | `notNull().references(() => users.id, { onDelete: "restrict" })` |
| `reviewMonth` | `text` | `notNull()` — Canonical `YYYY-MM` format (e.g. `"2026-12"`) for clean chronological sorting & uniqueness |
| `outputQuality` | `smallint` | `notNull()` — `CHECK (output_quality BETWEEN 1 AND 5)` |
| `attendance` | `smallint` | `notNull()` — `CHECK (attendance BETWEEN 1 AND 5)` |
| `teamwork` | `smallint` | `notNull()` — `CHECK (teamwork BETWEEN 1 AND 5)` |
| `overallScore` | `numeric(3, 2)` | `notNull()` — Server-computed average `((outputQuality + attendance + teamwork) / 3).toFixed(2)` |
| `comment` | `text` | `notNull()` — Manager written review comment (min 10 chars, trimmed) |
| `aiAssisted` | `boolean` | `notNull().default(false)` — Tracks whether the manager used Gemini Copilot while drafting (analytics/audit clarity) |
| `createdAt` | `timestamp with time zone` | `defaultNow().notNull()` |
| `updatedAt` | `timestamp with time zone` | `defaultNow().notNull()` |

**Constraints & Indexes on `reviews`:**
- **Unique Constraint `reviews_employee_month_uniq`:** `uniqueIndex("reviews_employee_month_uniq").on(table.employeeId, table.reviewMonth)` — Guarantees **one row per employee per month** and enables clean idempotent `ON CONFLICT DO UPDATE` upserts!
- **Index `reviews_month_idx`:** `(reviewMonth)` — Fast lookup for Manager's monthly roster status & team analytics.
- **Index `reviews_employee_idx`:** `(employeeId, reviewMonth DESC)` — Fast employee timeline queries.
- **DB Check Constraints:** Enforce `1 <= output_quality <= 5`, `1 <= attendance <= 5`, `1 <= teamwork <= 5` at the Postgres level.

---

### Table 3: `ai_insights`
Caches Gemini (`gemini-flash-lite-latest`) outputs in Postgres so repeat page loads are instant, deterministic, and immune to free-tier rate limits.

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | `defaultRandom().primaryKey()` |
| `scope` | `insightScopeEnum` | `notNull()` — `"team_pulse"` or `"employee_growth"` |
| `targetUserId` | `uuid` | Nullable (`null` for `"team_pulse"`, `employee.id` for `"employee_growth"`) |
| `periodMonth` | `text` | `notNull()` — `YYYY-MM` |
| `payload` | `jsonb` | `notNull()` — Validated structured JSON from Gemini |
| `sourceReviewCount` | `integer` | `notNull()` — Used to detect staleness when new reviews are submitted |
| `model` | `text` | `notNull().default("gemini-flash-lite-latest")` |
| `generatedAt` | `timestamp with time zone` | `defaultNow().notNull()` |

**Indexes on `ai_insights`:**
- Unique index on `(scope, COALESCE(target_user_id, '00000000-0000-0000-0000-000000000000'), period_month)` or separate partial unique indexes (`team_pulse` unique per `period_month`; `employee_growth` unique per `(target_user_id, period_month)`).

---

## 3. Supabase Security & RLS Strategy

Per `.agents/skills/supabase/SKILL.md`:
- Every table in the `public` schema **MUST have Row Level Security (RLS) enabled** (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`).
- Because this prototype uses dummy cookie-based auth (not Supabase Auth JWTs) and accesses Postgres strictly from Next.js server routes via `DATABASE_URL` (which connects as `postgres`), **do NOT expose tables to `anon` or `authenticated` Data API roles**.
- Add a clean SQL post-push setup or migration step:
  ```sql
  ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
  REVOKE ALL ON public.users, public.reviews, public.ai_insights FROM anon, authenticated;
  ```
- This guarantees zero accidental exposure via Supabase's auto-generated REST API while keeping Drizzle server-side queries working seamlessly.

---

## 4. Drizzle Client & Config Setup

### Files to Create
- `drizzle.config.ts` — Points to `./db/schema.ts`, `dialect: "postgresql"`, reads `process.env.DATABASE_URL`.
- `db/index.ts` — Exports singleton `db` using `postgres(process.env.DATABASE_URL!, { prepare: false, max: 10 })` + `schema`.
- `db/schema.ts` — Full table definitions, relations (`drizzle-orm` `relations`), and TypeScript inferred types (`User`, `Review`, `NewReview`, `AiInsight`).
- `db/seed.ts` — Idempotent seed script runnable via `bun run db:seed`.

### `package.json` Scripts to Add
```json
{
  "db:push": "drizzle-kit push",
  "db:generate": "drizzle-kit generate",
  "db:studio": "drizzle-kit studio",
  "db:seed": "bun run db/seed.ts"
}
```

---

## 5. Realistic 20-Employee Seed Plan (`db/seed.ts`)

To make the demo immediately compelling and test-ready for reviewers:
- **1 Manager:**
  - `Priya Sharma` (`priya.sharma@crystalgroup.in`, `Operations Manager`, `Cold Chain Ops`, passcode `crystal2026`).
- **20 Employees** across 5 realistic Crystal Group departments (4 employees per department):
  1. **Cold Chain Ops** (4): e.g., *Arjun Mehta*, *Kavya Nair*, *Rohan Kulkarni*, *Sneha Patel*
  2. **Fleet & Dispatch** (4): e.g., *Vikram Singh*, *Neha Verma*, *Imran Khan*, *Deepak Joshi*
  3. **Quality & Compliance** (4): e.g., *Ananya Iyer*, *Siddharth Rao*, *Meera Krishnan*, *Tarun Bansal*
  4. **Refrigeration Eng** (4): e.g., *Karthik Subramanian*, *Pooja Deshmukh*, *Aditya Sen*, *Nikhil Kapoor*
  5. **Warehouse & Inventory** (4): e.g., *Divya Menon*, *Rajesh Tiwari*, *Shruti Bose*, *Manish Gupta*
- **Historical Reviews (5–6 months: e.g. `2026-07` through `2026-12`):**
  - Seed **all 20 employees** for `2026-08`, `2026-09`, `2026-10`, `2026-11` (`80` historical reviews).
  - For the **current active month (`2026-12`)**, seed **14 of 20 employees** and intentionally leave **6 employees pending** (`Pending` status)!
    - **Why?** So when a reviewer logs in as the Manager, they immediately see a realistic `14 / 20 Reviewed (70%)` progress bar AND have 6 ready-to-review employees waiting in the Review Studio!
  - Include realistic performance arcs across the 20 employees:
    - High steady performers (`4.7–5.0`), improving trajectories (`3.0 -> 4.3`), and 2–3 employees with recent drops in Attendance or Output Quality (e.g., `4.3 -> 2.7`) so the Gemini **Team Pulse Brief** flags genuinely interesting coaching insights!
- **Pre-seeded AI Insights:**
  - Seed optional sample cached `ai_insights` OR let the first visit compute & cache via Gemini cleanly (better: leave `ai_insights` ready to populate on demand, with a deterministic fallback if `GEMINI_API_KEY` is absent in CI/offline environments).
