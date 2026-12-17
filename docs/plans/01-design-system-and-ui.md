# 01 — Design System, Visual Identity & Shared UI Architecture

## 1. Aesthetic Direction: "Crystal Precision"

Crystal Group is a **Cold Chain Solution Company** operating high-reliability logistics, refrigeration engineering, and compliance operations. Our UI must feel like an **engineered operational instrument**—clean, breathable, legible, and unmistakably tailored to Crystal Group rather than a generic SaaS template.

### Design Guardrails (Anti-Slop Rules)
- **NO generic warm-cream / terracotta palettes**, NO neon cyberpunk dark mode, NO rainbow gradient cards.
- **NO tracked-out ALL-CAPS eyebrows** above every card title, NO decorative `01 / 02 / 03` badges on non-sequential content, NO `→` arrows appended to every button label.
- **Use structure as information:** Borders, subtle frost tinting, monospace tabular metrics, and vertical timeline connectors encode hierarchy—never decoration.
- **Motion with restraint:** Use CSS transitions for interactive state feedback (score segment selection, drawer open, AI draft insertion, timeline expand). Avoid gratuitous bounce or staggered scroll-reveal animations on every card.

---

## 2. Color & Token System (`app/globals.css`)

Keep the existing Tailwind v4 `@theme inline` structure and `mist` neutral scale in `app/globals.css`, adding semantic tokens for **performance score bands** and **frost surfaces**.

### Core Palette (Light Mode Default)
| Token | Value (OKLCH / Hex ref) | Role |
| --- | --- | --- |
| `--background` | `oklch(0.992 0.002 225)` (`#FAFBFD`) | Crisp ice-white canvas |
| `--card` | `oklch(1 0 0)` (`#FFFFFF`) | Elevated workspace panels |
| `--sidebar` | `oklch(0.978 0.005 225)` (`#F4F7FA`) | Cool frost-mist navigation rail |
| `--foreground` | `oklch(0.165 0.015 235)` (`#0F1722`) | Deep slate ink |
| `--muted-foreground` | `oklch(0.50 0.02 225)` (`#5C6B7A`) | Secondary labels & metadata |
| `--primary` | `oklch(0.47 0.21 258)` (`#1D4ED8`) | Crystal Cobalt — primary actions & active indicators |
| `--border` | `oklch(0.91 0.008 225)` (`#E2E8F0`) | Crisp 1px structural hairlines |

### Semantic Performance Score Tokens (Add to `:root` and `.dark` in `app/globals.css`)
Scores range `1` to `5`. Every score badge, bar, and chart uses consistent semantic colors:

| Band | Score Range | Light Token | Meaning |
| --- | --- | --- | --- |
| `--score-exceptional` | `4.5 – 5.0` | `oklch(0.55 0.16 162)` (Glacier Emerald) | Exceeding expectations |
| `--score-strong` | `3.5 – 4.4` | `oklch(0.52 0.18 250)` (Crystal Cobalt) | Consistently meeting / strong |
| `--score-watch` | `2.5 – 3.4` | `oklch(0.68 0.16 72)` (Warm Amber) | Needs coaching / attention |
| `--score-critical` | `1.0 – 2.4` | `oklch(0.57 0.21 24)` (Alert Coral) | Immediate 1:1 intervention |

> **Chart Tokens:** Map `--chart-1` (`Output Quality`), `--chart-2` (`Attendance`), and `--chart-3` (`Teamwork`) to distinct, accessible cool-spectrum hues (Cobalt, Teal-Emerald, Indigo-Cyan) so Recharts multi-series lines and bar charts stay legible in both light and dark modes.

---

## 3. Typography System

Already configured in `app/layout.tsx`:
- **Display / Headings (`--font-heading` — Raleway):** Tight tracking (`tracking-tight`), semibold (`600`) to bold (`700`) for Hero titles, page headers, and section headings.
- **UI & Body (`--font-sans` — Inter):** Clean 14px–16px prose (`leading-relaxed`, max-width `< 72ch` for manager comments & AI briefs).
- **Telemetry & Numerics (`--font-mono` — Geist Mono):** Always apply `font-mono tabular-nums` to scores (`4.3 / 5.0`), percentages (`85%`), month identifiers (`2026-12`), and month-over-month deltas (`+0.4`, `-0.3`).

### Type Scale Rules
- Landing Hero H1: `text-4xl sm:text-5xl lg:text-6xl font-heading font-semibold tracking-tight`
- Dashboard Page Title: `text-2xl font-heading font-semibold tracking-tight`
- Card / Panel Title: `text-base font-heading font-semibold`
- Metric Big Value: `text-2xl sm:text-3xl font-mono font-semibold tabular-nums`
- Metadata / Timestamps: `text-xs text-muted-foreground font-mono`

---

## 4. Component Architecture & `@base-ui/react` Rules

### CRITICAL Implementation Rule (`base-nova` shadcn)
This project uses `@base-ui/react` (`^1.9.0`), **NOT** Radix UI.
1. **Never pass `asChild`** to `Button`, `SidebarMenuButton`, `SidebarMenuSubButton`, `DialogTrigger`, `DropdownMenuTrigger`, or `TooltipTrigger`.
2. **Always use `render={<Link href="..." />}`** or `render={<button ... />}` when composing interactive primitives.
   - Example:
     ```tsx
     <SidebarMenuButton isActive={isActive} render={<Link href="/manager" />}>
       <HugeiconsIcon icon={DashboardSquare01Icon} strokeWidth={2} />
       <span>Overview & Scoring</span>
     </SidebarMenuButton>
     ```
3. **Icons:** Import from `@hugeicons/react` and `@hugeicons/core-free-icons`. Keep stroke weight consistent (`strokeWidth={1.8}` or `2`).
4. **`cn` import:** Existing `lib/utils.ts` exports `cn` and `components/ui/*` also uses the `"cn"` package. Use `@/lib/utils` in all new app/feature components for clarity.

---

## 5. Shared Application Shell (`components/shell/`)

Refactor the starter `components/app-sidebar.tsx` and `app/dashboard/page.tsx` pattern into a reusable **role-aware dashboard shell** used by both `/manager/*` and `/employee/*`.

### Component Hierarchy
```text
components/
├── brand/
│   └── crystal-logo.tsx          # Custom crisp geometric Crystal Group SVG mark + wordmark
├── shell/
│   ├── dashboard-shell.tsx       # SidebarProvider + AppSidebar + SidebarInset + TopHeader
│   ├── app-sidebar.tsx           # Role-aware nav links (Manager vs Employee) + user footer card
│   ├── top-header.tsx            # SidebarTrigger, dynamic Breadcrumbs, Month Switcher, Role Badge, Sign Out / Switch Persona
│   └── theme-toggle.tsx          # Light/Dark mode switch (class-based .dark toggle)
├── shared/
│   ├── score-badge.tsx           # Semantic pill for 1–5 or 0.0–5.0 score
│   ├── score-dimension-bars.tsx  # Compact 3-row visual indicator for Output Quality, Attendance, Teamwork
│   ├── delta-pill.tsx            # +0.4 / -0.2 / 0.0 trend badge
│   └── empty-state.tsx           # Actionable empty state (never passive text)
```

### Sidebar Navigation Items by Role

**When `session.role === "manager"`:**
- **Workspace**
  - `Review Studio` (`/manager`) — Roster + Monthly Scoring Composer
  - `Team Directory` (`/manager/team`) — All 20 employees, filterable table & drawer
  - `Team Insights` (`/manager/insights`) — Recharts trends + Gemini Team Pulse Brief
- **Quick Context Footer**
  - Active manager avatar (`Priya Sharma — Operations Manager`)
  - `Switch Role` action (`/login`) & `Sign Out` button

**When `session.role === "employee"`:**
- **My Performance**
  - `Overview` (`/employee`) — Latest scores, 3-dimension summary, trajectory chart
  - `Feedback Timeline` (`/employee/timeline`) — Chronological monthly review history
  - `Growth Brief` (`/employee/growth`) — Gemini Personal Growth Brief & 30-day goals
- **Quick Context Footer**
  - Active employee avatar + Department badge
  - `Switch Account` (`/login/employee`) & `Sign Out` button

---

## 6. Landing & Auth Design Consistency

Even though `/` (Landing) and `/login*` (Auth) do **not** render the dashboard `AppSidebar`, they MUST share:
- The exact same `CrystalLogo`, typography (`Raleway` + `Inter` + `Geist Mono`), frost-white surface hierarchy, `1px` crisp borders (`border-border`), and Crystal Cobalt `--primary` CTA buttons.
- A shared `PublicHeader` (`components/brand/public-header.tsx`) on `/` and `/login*` with links to `Manager Portal` (`/login/manager`), `Employee Portal` (`/login/employee`), and theme toggle.
