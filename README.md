# Crystal People (Lite) — Monthly Performance Check-In Tool

Internal monthly performance check-in prototype for **Crystal Group** (*Cold Chain Solution Company*), built with **Next.js 16**, **Drizzle ORM + Supabase Postgres**, **shadcn/ui (`base-nova`)**, and **Google Gemini (`gemini-flash-lite-latest`)**.

---

## Key Features

- **Landing Page (`/`):** Editorial overview with an interactive Manager / Employee check-in preview.
- **Separate Role-Based Auth Screens (`/login`, `/login/manager`, `/login/employee`):** Dummy HMAC-cookie session auth. **1-click quick sign-ins were intentionally added for quick testing purposes** (1 Manager + 20 Employee personas) alongside the standard email & passcode (`crystal2026`) form.
- **Manager Workspace (`/manager`, `/manager/team`, `/manager/insights`):**
  - Split **Review Studio** with 20-employee roster, completion tracking (`14 / 20 Reviewed`), `1–5` segmented scoring for **Output Quality**, **Attendance**, and **Teamwork**, and idempotent monthly upserts.
  - **Gemini Review Copilot & Alignment Guardrail:** Draft constructive feedback from shorthand notes and catch score-vs-comment mismatches before saving.
  - **Team Directory & Insights:** Filterable 20-employee matrix, slide-over history drawer, Recharts dimension trends, and cached **Gemini Team Pulse Brief**.
- **Employee Workspace (`/employee`, `/employee/timeline`, `/employee/growth`):**
  - Personal overview with latest check-in summary and Recharts multi-month trajectory.
  - Clean vertical **Monthly Feedback Timeline** with dimension meters and manager comments.
  - **Gemini Personal Growth Brief** with consistent strengths and 3 concrete 30-day micro-goals.

---

## Tech Stack

- **Framework:** Next.js `16.5.3` (`cacheComponents: true`, `partialPrefetching: true`, `proxy.ts`)
- **UI:** Tailwind CSS v4, `shadcn/ui` (`@base-ui/react`), `@hugeicons/react`, `recharts`
- **Database & ORM:** Supabase Postgres + Drizzle ORM (`drizzle-orm`, `postgres`, `drizzle-kit`)
- **AI:** `@google/genai` (`gemini-flash-lite-latest`) with Zod structured outputs & Postgres caching (`ai_insights`)

---

## Local Setup

1. **Install dependencies:**
   ```bash
   bun install
   ```

2. **Configure environment variables (`.env`):**
   Copy `.env.example` to `.env` and set:
   ```env
   DATABASE_URL=postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
   GEMINI_API_KEY=your_gemini_api_key_here
   SESSION_SECRET=your_random_session_secret
   ```

3. **Apply migrations & seed the 20-employee dataset:**
   ```bash
   bun run db:migrate
   bun run db:seed
   ```

4. **Run the development server:**
   ```bash
   bun run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Vercel Deployment & Self-Hosting

- **Vercel:** Includes [`vercel.json`](./vercel.json) (`bun install` + `bun run build`) and `postinstall` (`next typegen`). Set `DATABASE_URL` (Supabase Transaction Pooler port `6543`), `GEMINI_API_KEY`, and `SESSION_SECRET` in Vercel Environment Variables.
- **Full Guide:** See [`docs/SELF_HOSTING.md`](./docs/SELF_HOSTING.md) for Vercel, Docker/VPS self-hosting, and troubleshooting.

---

## Demo Credentials & Quick Sign-In (Seeded Data)

> **Testing Note:** Because the assignment does not require a production auth system, **1-click quick sign-ins were added on `/login/manager` and `/login/employee` for quick testing purposes** so evaluators can switch between Manager and Employee views effortlessly. You can also test the credential form with passcode **`crystal2026`**.

### Manager Account (`/login/manager`)
| Role | Name | Email | Passcode | Department |
| --- | --- | --- | --- | --- |
| Operations Manager | Priya Sharma | `priya.sharma@crystalgroup.in` | `crystal2026` | Cold Chain Ops |

### Sample Employee Accounts (`/login/employee`)
20 employees are seeded across 5 departments (`firstname.lastname@crystalgroup.in` / `crystal2026`). Recommended personas for testing:

| Name | Email | Passcode | Department | Seeded Arc / Test Scenario |
| --- | --- | --- | --- | --- |
| Arjun Mehta | `arjun.mehta@crystalgroup.in` | `crystal2026` | Cold Chain Ops | Steady top performer (`4.7–5.0`) |
| Kavya Nair | `kavya.nair@crystalgroup.in` | `crystal2026` | Cold Chain Ops | Rising trajectory (`3.0 -> 4.3`) |
| Rohan Kulkarni | `rohan.kulkarni@crystalgroup.in` | `crystal2026` | Cold Chain Ops | Attendance dip flagged in Team Pulse |
| Imran Khan | `imran.khan@crystalgroup.in` | `crystal2026` | Fleet & Dispatch | Pending `2026-12` review (ready to score as Manager) |
| Meera Krishnan | `meera.krishnan@crystalgroup.in` | `crystal2026` | Quality & Compliance | Pending `2026-12` review |

> **December 2026 Seed State:** `14` of `20` employees are already reviewed for `2026-12`, and `6` (`Imran Khan`, `Meera Krishnan`, `Tarun Bansal`, `Aditya Sen`, `Shruti Bose`, `Manish Gupta`) are intentionally left **Pending** so evaluators can immediately test scoring and Gemini Review Copilot.

---

## Documentation

- Architecture & Agent Plans: [`docs/plans/README.md`](./docs/plans/README.md)
- One-Page Technical Document: [`docs/submission/one-page-technical-doc.md`](./docs/submission/one-page-technical-doc.md)
- AI Reflection Note: [`docs/submission/ai-reflection-note.md`](./docs/submission/ai-reflection-note.md)
