# 04 — Gemini AI Integration (`gemini-flash-lite-latest`)

## 1. Guiding Philosophy: Genuine Value vs. Decoration

The assignment explicitly warns:
> *"We will evaluate not just whether it works, but whether the AI adds genuine value vs. decoration."*

Instead of adding a generic floating "Ask AI" chatbot, we embed **purpose-built AI workflows** directly where managers and employees experience friction:

1. **For Managers (Drafting & Fairness):** Managers reviewing 20 employees every month suffer from *blank-page fatigue* and *score-comment drift* (writing vague praise alongside a `2/5` score).
   - **Feature 1A — Review Copilot (`draft`):** Manager clicks scores (`1–5`) and enters brief shorthand bullets (e.g. `"late twice to morning dock check, great cold-room calibration, helped Deepak"`). Gemini converts this into a specific, balanced, actionable review grounded in the employee's actual prior 3-month score trend.
   - **Feature 1B — Score-Comment Alignment Guardrail (`align_check`):** Before submitting, or on click, Gemini checks whether the written comment accurately reflects the numeric scores across Output Quality, Attendance, and Teamwork, flagging any mismatch (e.g., *"Attendance is 2/5, but your comment doesn't mention attendance or punctuality"*).
2. **For Managers (Pattern Detection Across 20 People):** Reading 20 rows across multiple months makes subtle regressions hard to spot.
   - **Feature 2 — Team Pulse Brief:** Synthesizes all reviews for the selected month + prior month deltas into structured **Coaching Priorities** (who needs a 1:1 and why), **Team Dimension Bottleneck** (e.g., Attendance dipped across Fleet & Dispatch), and **Recommended Manager Action**.
3. **For Employees (Turning Raw Scores into Growth):** A timeline of numbers and comments doesn't automatically tell an employee *what to do next*.
   - **Feature 3 — Personal Growth Brief & 30-Day Micro-Goals:** Reads the employee's multi-month history and extracts consistent strengths, a clear primary focus area, and 3 concrete, measurable 30-day actions tailored to Crystal Group's operational environment.

---

## 2. Technical Setup & SDK

- **Package:** `@google/genai` (official current Google Gen AI SDK for TypeScript/Node.js).
- **Model:** `gemini-flash-lite-latest` (per user specification).
- **Environment Variable:** `GEMINI_API_KEY` (server-only — NEVER prefix with `NEXT_PUBLIC_`).
- **Module Layout:**
  ```text
  lib/ai/
  ├── gemini.ts          # Singleton GoogleGenAI client + typed generateStructuredJson<T>() helper
  ├── prompts.ts         # Grounded prompt builders for Review Copilot, Team Pulse, and Employee Growth
  └── fallbacks.ts       # Deterministic rule-based fallback generator if GEMINI_API_KEY is missing or rate-limited
  ```

### Structured Output Pattern (Zero Parsing Flakes)
Use Gemini's native JSON mode (`responseMimeType: "application/json"` + `responseSchema`) paired with `zod` verification on the server:
```ts
const response = await ai.models.generateContent({
  model: "gemini-flash-lite-latest",
  contents: prompt,
  config: {
    responseMimeType: "application/json",
    temperature: 0.35,
    maxOutputTokens: 700,
  },
});
```
Always wrap `JSON.parse(response.text)` in a `try/catch` + `zodSchema.safeParse()`, and fall back gracefully to `lib/ai/fallbacks.ts` (returning `source: "fallback"` metadata so the UI stays functional and transparent even if the free-tier quota is momentarily exhausted).

---

## 3. API Endpoints & Exact Schemas

### Endpoint 1: `POST /api/ai/review-assist` (Manager Only)
Supports two actions: `"draft"` and `"align_check"`.

- **Request Schema:**
  ```ts
  {
    action: "draft" | "align_check",
    employeeId: string,
    reviewMonth: string,
    scores: {
      outputQuality: number, // 1..5
      attendance: number,    // 1..5
      teamwork: number,      // 1..5
    },
    roughNotes?: string,     // required for "draft" (e.g., 5–500 chars)
    draftComment?: string,   // required for "align_check"
  }
  ```
- **Server Context Enrichment:** Before calling Gemini, the API route queries the employee's name, job title, department, and **last 3 monthly reviews** from Postgres so Gemini's output references real trends (e.g., *"Teamwork improved from 3 to 4 this month"*).
- **Response (`action === "draft"`):**
  ```ts
  {
    suggestedComment: string,     // 2–4 crisp, constructive sentences (<= 450 chars)
    tone: "commendation" | "balanced" | "coaching",
    keyPointsIncluded: string[],  // 2–3 bullet confirmations
    source: "gemini" | "fallback"
  }
  ```
- **Response (`action === "align_check"`):**
  ```ts
  {
    aligned: boolean,
    confidence: "high" | "medium" | "low",
    warning: string | null,       // Specific mismatch explanation if !aligned
    suggestedAddition: string | null,
    source: "gemini" | "fallback"
  }
  ```

---

### Endpoint 2: `POST /api/ai/team-insights` (Manager Only)
Generates or returns a cached **Team Pulse Brief** for `month` (`YYYY-MM`).

- **Request:** `{ month: string, forceRefresh?: boolean }`
- **Caching Logic:**
  1. Query current `reviews` count for `month` (and previous month).
  2. Look up `ai_insights` where `scope = 'team_pulse'` and `periodMonth = month`.
  3. If cached row exists AND `cached.sourceReviewCount === currentReviewCount` AND `!forceRefresh`, return cached `payload` immediately (`cached: true`).
  4. Otherwise, build compact anonymized/structured prompt of all reviewed employees for `month` + month-over-month deltas, call `gemini-flash-lite-latest`, validate with Zod, upsert into `ai_insights`, and return (`cached: false`).
- **Response Payload (`TeamPulseInsight`):**
  ```ts
  {
    headline: string,             // 1-sentence executive summary of the team this month
    strongestDimension: "outputQuality" | "attendance" | "teamwork",
    watchDimension: "outputQuality" | "attendance" | "teamwork",
    priorityFollowUps: Array<{
      employeeId: string,
      employeeName: string,
      department: string,
      reason: string,             // Grounded in exact score/drop
      suggestedTalkingPoint: string
    }>,                           // Top 2–4 employees needing attention
    teamWin: string,              // 1 concrete highlight across the team
    recommendedAction: string     // 1 actionable team-level step for the manager
  }
  ```

---

### Endpoint 3: `POST /api/ai/employee-summary` (Employee or Manager)
Generates or returns a cached **Personal Growth Brief** for `employeeId`.

- **Request:** `{ employeeId?: string, forceRefresh?: boolean }` (Employees always resolve to `session.userId`; Managers may inspect any employee).
- **Caching Logic:** Checks `ai_insights` (`scope = 'employee_growth'`, `targetUserId = employeeId`, `periodMonth = latestReviewMonth`) and compares `sourceReviewCount` with total review count for that employee.
- **Response Payload (`EmployeeGrowthBrief`):**
  ```ts
  {
    trajectoryLabel: "Rising" | "Steady High" | "Recovering" | "Needs Focus",
    summary: string,              // 2-sentence synthesis of their recent check-ins
    consistentStrengths: string[],// 2–3 strengths cited from manager reviews
    primaryFocusArea: string,     // 1 clear dimension/theme to elevate
    microGoals: Array<{
      title: string,
      dimension: "Output Quality" | "Attendance" | "Teamwork",
      actionStep: string          // Specific 30-day habit
    }>                            // Exactly 3 concrete micro-goals
  }
  ```

---

## 4. Rate Limiting, Latency & Cost Safety

- `gemini-flash-lite-latest` is fast and lightweight, ideal for free-tier usage.
- **DB-backed caching (`ai_insights`)** ensures page visits do **zero** redundant Gemini calls unless new reviews are submitted or the user clicks **Refresh Brief**.
- **Prompt minimization:** Pass compact JSON summaries (scores + short comments), never huge prose blobs, keeping prompts under ~1,200 tokens.
- **Client UX:** Show clean skeleton states (`<Skeleton />`) with crisp status labels ("Synthesizing December check-ins...") and disable duplicate clicks while a request is in flight.

---

## 5. Assignment Submission Note Blueprint (for `docs/submission/`)

In Phase 6, include a concise **One-Page Technical Document** + **AI Reflection Note** answering:
1. **Why we used AI this way:** Managers face repetitive drafting and unconscious score-comment mismatch across 20 monthly reviews, while employees struggle to translate raw 1–5 scores into concrete next steps. Embedding `gemini-flash-lite-latest` into *review authoring*, *score-comment alignment*, *team pulse triage*, and *employee 30-day micro-goals*—backed by Postgres caching and strict JSON schemas—turns AI into measurable operational leverage rather than cosmetic chat UI.
2. **What we would improve with more time:**
   - Real Supabase Auth + Row-Level Security policies tied to `auth.uid()` and manager-team hierarchy tables.
   - Automated Slack/email digest reminders for pending monthly check-ins + scheduled background insight refresh.
   - Employee self-check-in reflection notes paired side-by-side with manager ratings prior to 1:1s.
   - AI bias/calibration analytics across multiple managers to spot lenient vs. strict grading drift.
