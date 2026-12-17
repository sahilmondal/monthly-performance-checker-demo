# 06 — AI Agent Execution Roadmap, File Manifest & Verification Gates

This document is the sequential execution script for AI agents implementing **Crystal People (Lite)**. Complete each phase in order, running the phase gate before moving on.

---

## Phase 0: Dependencies & Environment Baseline

### Packages to Install (via `bun add`)
1. Database & ORM:
   - `bun add drizzle-orm postgres server-only zod`
   - `bun add -d drizzle-kit tsx` (or run `bun run db/seed.ts` directly with Bun)
2. Gemini AI SDK:
   - `bun add @google/genai`
3. Verify `package.json` already has `recharts`, `@hugeicons/react`, `@hugeicons/core-free-icons`, `@base-ui/react`, `date-fns`, `cn`, `class-variance-authority`.

### Environment Variables (`.env` & `.env.example`)
Update `.env.example` (never commit real secrets!) with:
```env
# Supabase Postgres Transaction Pooler (port 6543) or Direct URL
DATABASE_URL=postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres

# Google Gemini API Key (server-only)
GEMINI_API_KEY=your_gemini_api_key_here

# HMAC secret for dummy session cookie signing
SESSION_SECRET=crystal-people-dev-session-secret-change-in-prod
```
> **Agent Note:** Check `.env` already has `DATABASE_URL` configured. Prompt the user or check for `GEMINI_API_KEY` and `SESSION_SECRET` before running live AI tests; implement deterministic fallbacks in `lib/ai/fallbacks.ts` so builds and UI flows never crash if `GEMINI_API_KEY` is temporarily unset.

**Gate P0:** `bun install` succeeds cleanly; `bun run lint` runs without errors.

---

## Phase 1: Database Schema, Supabase Push & 20-Employee Seed

### Files to Create / Edit
1. `drizzle.config.ts`
2. `db/schema.ts` — `users`, `reviews`, `aiInsights`, enums, indexes, relations, TypeScript types.
3. `db/index.ts` — `postgres(..., { prepare: false })` + singleton Drizzle client (`import "server-only"`).
4. `db/seed.ts` — Idempotent seed for 1 manager (`Priya Sharma`), 20 employees across 5 departments, and ~94 reviews (`2026-08`–`2026-11` for all 20, `2026-12` for 14 employees leaving 6 pending).
5. `db/rls.sql` (or apply via `execute_sql` / SQL snippet in seed) — Enable RLS on `public.users`, `public.reviews`, `public.ai_insights` and revoke `anon`/`authenticated` Data API privileges.
6. `package.json` — Add `db:push`, `db:generate`, `db:seed`, `db:studio` scripts.

**Gate P1:**
- `bun run db:push` applies schema to Supabase without error.
- `bun run db:seed` runs twice idempotently and populates 21 users (1 manager + 20 employees) and 94 reviews.
- Verify row counts in Supabase Postgres.

---

## Phase 2: Auth Session, `proxy.ts`, Shared Validators & API Routes

### Files to Create
1. `lib/auth/session.ts` — HMAC cookie signing/verification (`cp_session`), `getSession()`, `setSessionCookie()`, `clearSessionCookie()`.
2. `proxy.ts` — Next.js 16 route protection for `/manager/*`, `/employee/*`, `/dashboard/*`, `/login/*`.
3. `lib/validators/auth.ts`, `lib/validators/reviews.ts`, `lib/validators/ai.ts`.
4. `lib/api/response.ts` — `ok()`, `fail()`, `requireSession()`.
5. `lib/data/queries.ts` — Reusable server queries for employees, reviews, and team analytics.
6. API Routes:
   - `app/api/auth/login/route.ts`
   - `app/api/auth/logout/route.ts`
   - `app/api/auth/me/route.ts`
   - `app/api/auth/demo-users/route.ts`
   - `app/api/employees/route.ts`
   - `app/api/employees/[id]/route.ts`
   - `app/api/reviews/route.ts`
   - `app/api/reviews/[id]/route.ts`
   - `app/api/analytics/team/route.ts`

**Gate P2:**
- `curl` / script smoke tests confirm:
  - Unauthenticated `/api/employees` returns `401`.
  - Employee login -> `POST /api/reviews` returns `403`.
  - Manager login -> `GET /api/employees?month=2026-12` returns 20 employees (14 reviewed, 6 pending).
  - `POST /api/reviews` creates/updates a review row in Supabase and returns `overallScore` accurately.

---

## Phase 3: Gemini AI Layer (`gemini-flash-lite-latest`) & AI Endpoints

### Files to Create
1. `lib/ai/gemini.ts` — `@google/genai` client configured with `gemini-flash-lite-latest` + Zod structured output parsing.
2. `lib/ai/prompts.ts` — Grounded prompt builders for `draft`, `align_check`, `team_pulse`, and `employee_growth`.
3. `lib/ai/fallbacks.ts` — Deterministic rule-based fallbacks when API key is missing or offline.
4. AI API Routes:
   - `app/api/ai/review-assist/route.ts`
   - `app/api/ai/team-insights/route.ts`
   - `app/api/ai/employee-summary/route.ts`

**Gate P3:**
- Test `POST /api/ai/review-assist` (`draft` + `align_check`), `POST /api/ai/team-insights`, and `POST /api/ai/employee-summary`.
- Confirm `ai_insights` rows cache properly in Supabase on repeat calls (`cached: true`).

---

## Phase 4: Design System Tokens, Shared Shell & Brand Components

### Files to Create / Refactor
1. `app/globals.css` — Refine Crystal Precision palette + add `--score-exceptional`, `--score-strong`, `--score-watch`, `--score-critical`, and chart color tokens (`--chart-1..5`).
2. `app/layout.tsx` — Update page `<title>` & metadata to *"Crystal People — Monthly Performance Check-Ins | Crystal Group"*, wrap with `TooltipProvider` / theme script if needed.
3. `components/brand/crystal-logo.tsx` & `components/brand/public-header.tsx`.
4. `components/shell/app-sidebar.tsx` (replacing starter `components/app-sidebar.tsx`), `components/shell/top-header.tsx`, `components/shell/dashboard-shell.tsx`, `components/shell/theme-toggle.tsx`.
5. `components/shared/score-badge.tsx`, `components/shared/score-dimension-bars.tsx`, `components/shared/delta-pill.tsx`, `components/shared/empty-state.tsx`.

> **Reminder:** Use `@base-ui/react` `render={...}` props everywhere; never use `asChild`.

**Gate P4:** TypeScript check (`bunx tsc --noEmit`) passes cleanly.

---

## Phase 5: Frontend Pages (Landing, Auth Screens, Manager & Employee Dashboards)

### Files to Create / Replace
1. **Landing Page:**
   - `app/page.tsx` + `components/landing/hero-interactive-preview.tsx`
2. **Auth Screens:**
   - `app/login/layout.tsx`
   - `app/login/page.tsx`
   - `app/login/manager/page.tsx`
   - `app/login/employee/page.tsx`
   - `components/auth/manager-login-form.tsx`
   - `components/auth/employee-login-picker.tsx`
3. **Manager Dashboard:**
   - `app/manager/layout.tsx` (wraps children in `DashboardShell` inside `<Suspense>`)
   - `app/manager/page.tsx` + `components/manager/review-studio.tsx` + `components/manager/score-selector.tsx` + `components/manager/ai-copilot-panel.tsx`
   - `app/manager/team/page.tsx` + `components/manager/team-directory.tsx`
   - `app/manager/insights/page.tsx` + `components/manager/team-insights-view.tsx`
4. **Employee Dashboard:**
   - `app/employee/layout.tsx` (wraps children in `DashboardShell` inside `<Suspense>`)
   - `app/employee/page.tsx` + `components/employee/overview-view.tsx`
   - `app/employee/timeline/page.tsx` + `components/employee/feedback-timeline.tsx`
   - `app/employee/growth/page.tsx` + `components/employee/growth-brief-view.tsx`
5. **Legacy Redirect:**
   - `app/dashboard/page.tsx` — Server redirect based on session (`/manager`, `/employee`, or `/login`).

**Gate P5:**
- `bun run build` passes with **zero** Next.js 16 `cacheComponents` / `<Suspense>` / TypeScript errors!
- `bun run lint` passes with zero errors.

---

## Phase 6: End-to-End Verification & Assignment Submission Docs

### Verification Checklist
1. **Live Browser Walkthrough:**
   - `/` renders cleanly at desktop (`1440px`) and mobile (`390px`), interactive preview toggles smoothly.
   - `/login` -> `/login/manager` -> sign in as *Priya Sharma* -> lands on `/manager` showing `14/20 Reviewed`.
   - Select a pending employee -> adjust Output Quality, Attendance, Teamwork `1–5` -> enter rough notes -> click **Draft with Gemini** -> verify AI draft populates -> test **Check Alignment** -> click **Save Monthly Review** -> verify count updates to `15/20` and persists across full page reload.
   - Visit `/manager/team` -> open slide-over drawer for the newly reviewed employee -> confirm new review appears.
   - Visit `/manager/insights` -> verify Recharts charts render and **Team Pulse Brief** displays structured priorities.
   - Sign out -> `/login/employee` -> pick the newly reviewed employee -> lands on `/employee` -> verify new December review appears on `/employee/timeline` -> visit `/employee/growth` -> verify **Personal Growth Brief** & 30-day micro-goals render.
2. **Submission Artifacts (`docs/submission/`):**
   - `docs/submission/one-page-technical-doc.md` — Concise 1-page architecture summary (stack, schema, security, Next.js 16 patterns, Gemini integration).
   - `docs/submission/ai-reflection-note.md` — Answer to *"Why did you use AI the way you did, and what would you improve with more time?"*
   - Update root `README.md` with setup instructions, seeded demo credentials, architecture overview, and screenshots/routes.

**Gate P6:** All browser flows verified, `bun run lint` + `bun run build` green, submission docs complete.
