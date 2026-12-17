# Crystal People (Lite) — Master Architecture & AI Agent Playbook

> **Assignment:** Crystal Group — Hiring Assignment *Crystal People (Lite)*  
> **Company Context:** Crystal Group (*Cold Chain Solution Company*) — Monthly performance check-ins for a 20-employee team.  
> **Target Outcome:** A polished, production-grade Next.js prototype that satisfies every assignment requirement, persists to Supabase Postgres via Drizzle ORM, implements role-separated dummy auth + dedicated dashboards, and integrates Google Gemini (`gemini-flash-lite-latest`) for high-utility AI workflows.

---

## 1. Document Map

AI agents executing this project MUST read these documents in order before writing code:

| Document | Scope | Primary Audience |
| --- | --- | --- |
| [01-design-system-and-ui.md](./01-design-system-and-ui.md) | Visual identity ("Crystal Precision"), tokens, typography, `base-nova` `@base-ui/react` rules, shared `AppSidebar` shell, charts | Frontend / UI agents |
| [02-database-drizzle-supabase.md](./02-database-drizzle-supabase.md) | Drizzle ORM schema (`users`, `reviews`, `ai_insights`), Supabase pooling (`prepare: false`), RLS posture, 20-employee seed | Backend / DB agents |
| [03-backend-api-and-auth.md](./03-backend-api-and-auth.md) | Dummy session cookies, `proxy.ts` route protection, API contracts (`/api/auth/*`, `/api/employees`, `/api/reviews`, `/api/analytics/*`) | Backend / API agents |
| [04-ai-gemini-integration.md](./04-ai-gemini-integration.md) | `gemini-flash-lite-latest` integration, Review Copilot, Score-Comment Alignment Guardrail, Team Pulse & Employee Growth Brief, fallback/caching | AI / Backend agents |
| [05-frontend-pages-and-flows.md](./05-frontend-pages-and-flows.md) | Full specs & ASCII layouts for `/`, `/login`, `/login/manager`, `/login/employee`, `/manager/*`, and `/employee/*` | Frontend agents |
| [06-agent-execution-roadmap.md](./06-agent-execution-roadmap.md) | Ordered phases (`P0`–`P6`), package installs, env setup, exact file manifest, and verification gates | All agents / Orchestrator |

---

## 2. Core Product & Assignment Requirements Checklist

From `Developer Assignment.pdf`:
1. **Two User Roles:**
   - **Manager:** Score team members monthly (`1–5`) across **Output Quality**, **Attendance**, and **Teamwork**. Add a written comment per review and submit.
   - **Employee:** View personal score history and manager feedback in a clean chronological timeline.
2. **Simple Login (Dummy Auth):**
   - Hardcoded / seeded team accounts; no real password/OAuth system needed, but clean **separate auth screens** (`/login`, `/login/manager`, `/login/employee`) with 1-click demo sign-in + credential form and cookie-backed active session.
3. **Database (Supabase Postgres via Drizzle ORM):**
   - One row per monthly review (`employee_id`, `manager_id`, `review_month`, `output_quality`, `attendance`, `teamwork`, `overall_score`, `comment`, `created_at`, `updated_at`).
   - Seeded with **20 employees** + **1 operations manager** (optionally 1 backup lead) and **4–6 months of realistic historical reviews** so timelines, team analytics, and AI summaries work immediately on first boot.
4. **Meaningful AI Integration (`gemini-flash-lite-latest`):**
   - Grounded in real database records — **no decorative AI chatboxes or generic badges**.
   - Three cohesive, high-value capabilities:
     1. **Manager Review Copilot & Alignment Check** — Turns rough bullet notes + numeric scores + prior history into specific, constructive feedback, and flags score-vs-comment mismatches before submission.
     2. **Manager Team Pulse Brief** — Surfaces employees needing 1:1 follow-up (e.g., sudden dimension drops), team-wide dimension trends, and concrete 1:1 talking points.
     3. **Employee Personal Growth Brief** — Synthesizes longitudinal strengths, recurring growth areas, and 3 concrete 30-day micro-goals.
5. **Submission Deliverables:**
   - Hosted URL + GitHub link + **1-page technical document** + **short note** (*"Why did you use AI the way you did, and what would you improve with more time?"*). Draft templates for these live in `docs/submission/` (planned in Phase 6).

---

## 3. Repository & Framework Constraints (CRITICAL for AI Agents)

Agents MUST respect the exact versions and configurations already present in this repo:

| Item | Observed Configuration | Agent Rule |
| --- | --- | --- |
| **Next.js** | `16.5.3` (`package.json`) | Read `node_modules/next/dist/docs/` before writing advanced App Router features. Use `proxy.ts` (NOT `middleware.ts`). |
| **Caching & PPR** | `cacheComponents: true`, `partialPrefetching: true` (`next.config.ts`) | Dynamic reads (`cookies()`, `headers()`, uncached DB queries) MUST be wrapped in `<Suspense>` or inside `'use cache'` functions where appropriate. Do **NOT** export `runtime = 'edge'` or `runtime = 'nodejs'` or `dynamic = 'force-dynamic'` (incompatible with `cacheComponents: true`). |
| **React** | `19.3.1` | Server Components by default; mark interactive leaves with `'use client'`. |
| **shadcn/ui** | Style `base-nova` (`components.json`) backed by `@base-ui/react` (`^1.9.0`) | **Do NOT use `asChild`!** Use Base UI's `render={<Link href="..." />}` prop pattern as seen in `components/app-sidebar.tsx` and `components/ui/button.tsx`. |
| **Icons** | `@hugeicons/react` + `@hugeicons/core-free-icons` | Use `<HugeiconsIcon icon={...} strokeWidth={2} />` consistently. Do **not** install `lucide-react` unless strictly required; prefer Hugeicons everywhere for consistency. |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/turbopack` + `app/globals.css`) | Keep semantic CSS variables in `app/globals.css`. Avoid conflicting Tailwind utility overrides. |
| **Fonts** | `Raleway` (`--font-heading`), `Inter` (`--font-sans`), `Geist_Mono` (`--font-mono`) in `app/layout.tsx` | Use `font-heading` for display/page titles, `font-sans` for body/UI, `font-mono tabular-nums` for scores, timestamps, and deltas. |
| **Charts** | `recharts` `^3.8.0` + `components/ui/chart.tsx` | Use existing shadcn `ChartContainer`, `ChartTooltip`, `ChartTooltipContent` wrappers. |
| **Package Manager** | `bun@1.4.4` (`bun.lock`) | Run installs and scripts with `bun add`, `bun run dev`, `bun run build`, `bun run lint`. |

---

## 4. High-Level Route & Architecture Map

```text
/                         -> Public Landing Page (Crystal People overview, interactive preview, role portals)
/login                    -> Role Gateway (choose Manager or Employee sign-in)
/login/manager            -> Dedicated Manager Auth Screen (demo quick-fill + credentials)
/login/employee           -> Dedicated Employee Auth Screen (20-employee selector + credentials)

/manager                  -> Manager Overview & Monthly Review Workspace (20-person roster + live scoring composer + Gemini Copilot)
/manager/team             -> Full 20-Employee Directory, completion matrix, score history drawer
/manager/insights         -> Team Analytics (Recharts trends & dimension distribution) + Gemini Team Pulse Brief

/employee                 -> Employee Home & Latest Check-In Summary + Recharts Trajectory
/employee/timeline        -> Full Monthly Score History & Manager Feedback Timeline
/employee/growth          -> Gemini Personal Growth Brief & 30-Day Micro-Goals

/dashboard                -> Legacy starter route -> redirect to /manager, /employee, or /login based on session cookie
```

### API Surface (`app/api/...`)

```text
POST   /api/auth/login            -> Validate dummy role/credentials, set HttpOnly session cookie
POST   /api/auth/logout           -> Clear session cookie
GET    /api/auth/me               -> Return current session user profile

GET    /api/employees             -> List 20 employees + review completion status for ?month=YYYY-MM (Manager)
GET    /api/employees/[id]        -> Employee profile + full monthly review history

GET    /api/reviews               -> List reviews filtered by ?employeeId=&month=
POST   /api/reviews               -> Upsert/create monthly review (1–5 scores + comment, Manager only)
PATCH  /api/reviews/[id]          -> Update an existing review (Manager only)

GET    /api/analytics/team        -> Monthly averages, dimension breakdowns, completion rate, deltas

POST   /api/ai/review-assist      -> Gemini: draft/polish comment from rough notes OR check score-comment alignment
POST   /api/ai/team-insights      -> Gemini: generate/fetch cached Team Pulse Brief for a month
POST   /api/ai/employee-summary   -> Gemini: generate/fetch cached Personal Growth Brief for an employee
```
