# Crystal People (Lite) — One-Page Technical Document

## 1. Overview & Architecture
**Crystal People (Lite)** is an internal monthly performance check-in platform built for **Crystal Group** (*Cold Chain Solution Company*) to manage monthly reviews across a 20-employee team.

- **Frontend:** Next.js `16.5.3` (App Router with `cacheComponents: true` and `partialPrefetching: true`), React `19.3.1`, Tailwind CSS v4, `shadcn/ui` (`base-nova` / `@base-ui/react`), Hugeicons, and Recharts `3.8.0`.
- **Backend:** Next.js Route Handlers (`app/api/**`) validated with Zod v4, plus Next.js 16 `proxy.ts` for role-aware route gating.
- **Database:** Supabase Managed Postgres accessed via **Drizzle ORM** (`drizzle-orm` + `postgres` driver with `prepare: false` for Supavisor transaction pooling).
- **AI Engine:** Google Gemini (`gemini-flash-lite-latest`) via `@google/genai` using structured JSON responses, Zod validation, Postgres caching, and deterministic fallbacks.

---

## 2. Data Model (Supabase Postgres + Drizzle ORM)
Defined in `db/schema.ts`:
1. **`users`** — Stores the operations manager (`Priya Sharma`) and 20 employees across 5 departments (*Cold Chain Ops, Fleet & Dispatch, Quality & Compliance, Refrigeration Eng, Warehouse & Inventory*).
2. **`reviews`** — **One row per monthly review** (`employee_id`, `manager_id`, `review_month` as `YYYY-MM`, `output_quality` 1–5, `attendance` 1–5, `teamwork` 1–5, server-computed `overall_score`, `comment`, `ai_assisted`, `created_at`, `updated_at`). Enforces Postgres `CHECK (1..5)` constraints and a unique index on `(employee_id, review_month)` for idempotent upserts.
3. **`ai_insights`** — Caches `team_pulse` (per month) and `employee_growth` (per employee + month) payloads in `jsonb` alongside `source_review_count` for automatic staleness detection.

**Security:** Row-Level Security (RLS) is enabled on all `public` tables (`db/rls.sql`), and `anon` / `authenticated` PostgREST privileges are revoked so data is accessed exclusively through server-side Drizzle routes.

---

## 3. Role Separation & Auth Flow
- **Dummy Auth (`cp_session` cookie):** `POST /api/auth/login` supports both 1-click demo persona selection and email/passcode credentials (`crystal2026`), signing an `HttpOnly`, `SameSite=Lax` HMAC-SHA256 cookie.
- **Separate Auth Screens:** `/login` (gateway), `/login/manager`, and `/login/employee` (with department/search filtering across all 20 employees).
- **`proxy.ts` & Server Guards:** Enforces role isolation so employees cannot access `/manager/*` or manager APIs (`403`), and managers cannot access `/employee/*`.

---

## 4. Meaningful AI Integration (`gemini-flash-lite-latest`)
1. **Manager Review Copilot (`POST /api/ai/review-assist`):**
   - **Draft Mode:** Combines numeric scores, manager shorthand bullets, and the employee's trailing 3-month history from Postgres into specific, constructive feedback.
   - **Alignment Guardrail:** Detects mismatches between numeric ratings (e.g., `2/5` Attendance) and overly positive or incomplete comments before submission.
2. **Manager Team Pulse Brief (`POST /api/ai/team-insights`):** Synthesizes all reviews for a month + month-over-month deltas into priority 1:1 follow-ups, dimension bottlenecks, and concrete talking points.
3. **Employee Personal Growth Brief (`POST /api/ai/employee-summary`):** Translates longitudinal score history and manager comments into recurring strengths, a primary focus area, and 3 concrete 30-day micro-goals.
