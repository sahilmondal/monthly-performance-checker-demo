# 05 — Frontend Pages, Layouts & User Flows

> **UI Consistency Rule:** Every route shares the **Crystal Precision** token system (`app/globals.css`), `Raleway` headings, `Inter` body text, `Geist Mono` tabular metrics, `@hugeicons/react` icons, and Base UI `render={...}` composition (`components.json`: `base-nova`).

---

## 1. Root Landing Page (`app/page.tsx`)

### Purpose
Welcomes evaluators and Crystal Group team members on `/` with immediate product clarity, role-based entry points, and a **live interactive preview** of the Crystal People scoring & timeline experience (rendered from real static/cached demo snapshot data—no login required to appreciate the craftsmanship).

### Layout Structure (Asymmetric Editorial + Interactive Telemetry)
```text
+-----------------------------------------------------------------------+
| [CrystalLogo] Crystal People          Manager Login | Employee Login  |
+-----------------------------------------------------------------------+
|                                                                       |
|  LEFT COLUMN (55%)                    RIGHT COLUMN (45%)              |
|  Monthly performance check-ins        +-----------------------------+ |
|  for Crystal Group's 20-person        | Interactive Check-In Card   | |
|  cold-chain team.                     | [Toggle: Manager | Employee]| |
|                                       |                             | |
|  Score Output Quality, Attendance,    |  Arjun Mehta · Cold Chain   | |
|  and Teamwork in minutes—backed by    |  Output Quality [1][2][3][4]| |
|  Gemini review coaching and clear     |  Attendance     [1][2][3][4]| |
|  employee feedback timelines.         |  Teamwork       [1][2][3][4]| |
|                                       |                             | |
|  [Enter Manager Portal]               |  "Consistent dock safety..."| |
|  [View Employee Timeline]             |  Gemini Alignment: Verified | |
|                                       +-----------------------------+ |
+-----------------------------------------------------------------------+
|  3-COLUMN SYSTEM CAPABILITIES (clean 1px hairline grid, no clutter)   |
|  - Structured 1–5 Scoring             - Longitudinal Timeline         |
|  - Gemini Review Copilot & Pulse      - Supabase + Drizzle Persistence|
+-----------------------------------------------------------------------+
|  FOOTER: Crystal Group · Internal Hiring Prototype 2026 · Demo Info   |
+-----------------------------------------------------------------------+
```

### Interactive Hero Detail (The "Memorable Element")
- The right-hand **Interactive Check-In Preview** lets a visitor click between **Manager View** (adjusting 1–5 segmented pills and seeing the live average + alignment check update) and **Employee View** (seeing a clean 3-month score sparkline and timeline snippet) right on `/`, before even signing in.
- Zero fake stats or marketing fluff—every label explains what the real tool actually does.

---

## 2. Separate Auth Screens (`/login`, `/login/manager`, `/login/employee`)

### Design & Shared Layout (`app/login/layout.tsx`)
Clean centered split-panel or focused auth canvas on `--background` with `PublicHeader`, returning smoothly between `/`, `/login/manager`, and `/login/employee`.

### Route A: `/login` (Role Gateway)
- Displays two side-by-side role cards:
  - **Manager Portal** (*Operations & Team Lead* — score the 20-person team, run alignment checks, review Team Pulse insights) -> links to `/login/manager`.
  - **Employee Portal** (*Team Member* — view monthly score history, manager feedback timeline, and 30-day Growth Brief) -> links to `/login/employee`.
- If the user already has an active `cp_session` cookie, show a subtle top banner: *"Signed in as Priya Sharma (Manager)"* with buttons **Go to Dashboard** and **Switch Account**.

### Route B: `/login/manager` (Dedicated Manager Auth Screen)
- Left/Top: Role explanation & back link to `/login`.
- **1-Click Demo Access Card:** *Priya Sharma — Operations Manager (Cold Chain Ops)* with button **Sign in as Priya Sharma**.
- **Email & Passcode Form:** Pre-hinted dummy credentials (`priya.sharma@crystalgroup.in` / `crystal2026`) calling `POST /api/auth/login` (`mode: "credentials", expectedRole: "manager"`), showing inline validation errors if mismatched.

### Route C: `/login/employee` (Dedicated Employee Auth Screen)
- **Quick Persona Picker (All 20 Employees):**
  - Search input + Department filter pills (`All`, `Cold Chain Ops`, `Fleet & Dispatch`, `Quality & Compliance`, `Refrigeration Eng`, `Warehouse & Inventory`).
  - Highlights 3 recommended demo personas at top for evaluators (e.g., *Arjun Mehta — Rising Trajectory*, *Ananya Iyer — Steady Top Performer*, *Vikram Singh — Recent Attendance Dip*), plus scrollable grid of all 20 employees. Clicking any employee card signs in immediately via `POST /api/auth/login` (`mode: "persona"`).
- **Email & Passcode Tab / Form:** Standard credential login for any employee email + `crystal2026`.

---

## 3. Manager Dashboard (`/manager`, `/manager/team`, `/manager/insights`)

All `/manager*` routes render inside `DashboardShell` (`SidebarProvider` + `AppSidebar` + `TopHeader`).
Remember Next.js 16 `cacheComponents: true`: wrap dynamic server data fetches in `<Suspense>` with bespoke skeleton loaders.

### Route A: `/manager` — Review Studio (Primary Workspace)
Designed for fast, friction-free monthly scoring across 20 employees.

```text
+--------+------------------------------------------------------------------+
|        | Header: Review Studio  | Month: [Dec 2026 v] | [Manager: Priya] |
|        +------------------------------------------------------------------+
|  SIDE  | KPI Strip (4 compact metric cells):                              |
|  BAR   | [14/20 Reviewed (70%)] [Team Avg: 4.18] [MoM: +0.14] [2 Flagged] |
|        +------------------------------+-----------------------------------+
|  -Rev  | EMPLOYEE ROSTER (Left 40%)   | REVIEW COMPOSER (Right 60%)       |
|  -Team | [Search...] [All|Pending|Done| Selected: Vikram Singh (Pending)  |
|  -Ins  |                              | Prev Month: 4.00 | Dept: Fleet    |
|        | > Arjun Mehta   [4.7] [Done] |                                   |
|        | * Vikram Singh  [--] [Pend.] | Output Quality  [1][2][3][4][5]   |
|        |   Neha Verma    [4.3] [Done] | Attendance      [1][2][3][4][5]   |
|        |   ... (all 20)               | Teamwork        [1][2][3][4][5]   |
|        |                              | Live Overall: 3.33 / 5.00         |
|        |                              |                                   |
|        |                              | Rough Notes (Optional for AI):    |
|        |                              | [late to 2 morning dispatches...] |
|        |                              | [✨ Draft with Gemini]            |
|        |                              |                                   |
|        |                              | Written Feedback:                 |
|        |                              | [textarea...]                     |
|        |                              | [Check Alignment] [Save Review]   |
+--------+------------------------------+-----------------------------------+
```

#### Key Interactions on `/manager`
1. **Month Switcher (`YYYY-MM`):** Changing the month updates `?month=YYYY-MM` and refreshes roster completion + allows viewing/editing any month's review.
2. **Roster Filtering:** Instant client search + status filter (`All (20)`, `Pending (6)`, `Reviewed (14)`) + department filter.
3. **1–5 Segmented Score Selectors:** Accessible radio-group / button-group (`[1] [2] [3] [4] [5]`) with descriptive micro-labels (`1 = Critical`, `3 = Meets Standard`, `5 = Exceptional`) and keyboard arrow navigation.
4. **Gemini Review Copilot:**
   - Optional shorthand notes box -> **Draft with Gemini** calls `POST /api/ai/review-assist` (`action: "draft"`). Inserts suggested feedback into an editable preview or directly populates the comment box with a clear `"AI Draft — Review & Edit"` tag and an `"Undo"` button.
   - **Check Alignment** calls `POST /api/ai/review-assist` (`action: "align_check"`). Displays an inline status card: green `"Scores and feedback are aligned"` OR amber warning explaining the mismatch + 1-click suggestion to append.
5. **Submit / Update Review:**
   - Button label dynamically matches state: `"Save Monthly Review"` (new) or `"Update Monthly Review"` (editing existing).
   - Optimistic UI update + toast confirmation (`"Review saved for Vikram Singh (Dec 2026)"`), automatically increments `Reviewed` counter and advances focus or updates roster badge cleanly.
6. **Quick History Tab inside Right Pane:** Switch between `Write Review` and `Recent History (Last 3 Months)` without leaving `/manager`.

---

### Route B: `/manager/team` — 20-Employee Directory & Matrix
- Clean `@tanstack` or shadcn `Table` listing all 20 employees:
  - Employee Name + Code + Avatar, Department, Job Title, Latest Output / Attendance / Teamwork scores, Overall Score, MoM Delta, and Review Status.
- Clicking any row opens a **Slide-over Detail Sheet** (`components/ui/sheet.tsx`) showing that employee's full historical review timeline and a direct `"Score for [Month]"` link back to `/manager?employeeId=...`.

---

### Route C: `/manager/insights` — Team Analytics & Gemini Team Pulse
- **Top Charts (Recharts via `components/ui/chart.tsx`):**
  1. **6-Month Dimension Trend (LineChart):** Plots monthly team averages for `Output Quality`, `Attendance`, and `Teamwork`.
  2. **Department Comparison (BarChart):** Side-by-side average scores across Crystal Group's 5 departments for the active month.
- **Gemini Team Pulse Brief Card:**
  - Displays cached or freshly generated `TeamPulseInsight` (`POST /api/ai/team-insights`):
    - Executive headline + Team Win callout
    - Strongest vs. Watch dimension badges
    - **Priority 1:1 Follow-Ups** list with exact reason (e.g., *"Attendance dropped 4 -> 2"*) and a suggested 1:1 talking point + direct link `"Open Review"` to jump to that employee.
    - `"Refresh Team Pulse"` button (`forceRefresh: true`).

---

## 4. Employee Dashboard (`/employee`, `/employee/timeline`, `/employee/growth`)

### Route A: `/employee` — Personal Performance Overview
```text
+--------+------------------------------------------------------------------+
|        | Header: My Performance | Employee: Arjun Mehta · Cold Chain Ops |
|        +------------------------------------------------------------------+
|  SIDE  | Hero Summary Card:                                               |
|  BAR   | Latest Check-In (Dec 2026): 4.67 / 5.00 (+0.34 vs Nov)           |
|        | Output Quality [4/5]  Attendance [5/5]  Teamwork [5/5]           |
|  -Over | Manager Comment: "Arjun led the new cryo-sensor calibration..."    |
|  -Time +----------------------------------+-------------------------------+
|  -Grow | Score Trajectory (Recharts Line) | Dimension Averages (6-Mo)     |
|        | Aug -> Sep -> Oct -> Nov -> Dec  | Output: 4.4 | Att: 4.8 | TW:4.6|
|        +----------------------------------+-------------------------------+
|        | Recent Timeline Preview (Last 3 Months) -> [View Full Timeline]  |
+--------+------------------------------------------------------------------+
```

### Route B: `/employee/timeline` — Clean Monthly Feedback Timeline
Directly fulfills: *"Employee — View personal score history and manager feedback in a clean timeline."*
- **Filter Controls:** Filter by year/month range or highlight a specific dimension (`All`, `Output Quality`, `Attendance`, `Teamwork`).
- **Vertical Timeline Layout:**
  - Clean vertical rail (`border-l-2 border-border`) with semantic node dots colored by that month's overall score band.
  - Each timeline card displays:
    - Month (`December 2026`) + exact submission timestamp (`Dec 15, 2026 · 14:32 IST`) + Reviewer (`Priya Sharma`)
    - Overall Score badge + Delta vs. previous month (`+0.33`)
    - Three crisp dimension meters (`Output Quality: 4/5`, `Attendance: 5/5`, `Teamwork: 5/5`)
    - Full written manager feedback in high-legibility `Inter` prose (`max-w-[68ch]`).
- **Empty State:** If a newly added employee has 0 reviews yet, render a clean actionable empty state explaining when monthly check-ins appear.

### Route C: `/employee/growth` — Gemini Personal Growth Brief
- Calls `POST /api/ai/employee-summary` (automatically loads cached brief or generates once on first visit).
- Displays:
  - **Trajectory Badge** (`Rising`, `Steady High`, `Recovering`, `Needs Focus`) + 2-sentence synthesis.
  - **Consistent Strengths** (chips/list extracted from manager feedback).
  - **Primary Focus Area** (clear dimension + rationale).
  - **3 Concrete 30-Day Micro-Goals** (cards tagged by dimension with specific actionable habits).
  - `"Regenerate Growth Brief"` button (`forceRefresh: true`).
