# AI Reflection Note — Crystal People (Lite)

## Why did we use AI the way we did?
Across a 20-person team, monthly check-ins fail for two very human reasons:
1. **Manager fatigue & score-comment drift:** Scoring 20 people every month leads to generic one-liners or mismatches where a manager gives a `2/5` in Attendance but writes *"Solid month overall!"*, leaving the employee confused.
2. **Actionability gap for employees:** Seeing a `3.67 / 5.00` score and a short paragraph doesn't automatically tell an employee what habit to change over the next 30 days.

Rather than adding a decorative chat widget, we embedded **`gemini-flash-lite-latest`** directly at those three friction points:
- **Review Copilot (`draft`)** turns quick operational shorthand + actual prior-month deltas into specific, balanced feedback that the manager always reviews and edits before saving.
- **Score-Comment Alignment Check (`align_check`)** acts as a fairness guardrail before submission, flagging when a low dimension score isn't addressed in the written comment.
- **Team Pulse & Personal Growth Briefs** turn raw rows in Postgres into 1:1 coaching priorities for managers and 30-day micro-goals for employees, cached in `ai_insights` so repeat visits are instant and free-tier friendly.

Every AI call returns strict Zod-validated JSON grounded in real Supabase rows, with deterministic fallbacks if the API key is absent or rate-limited.

## What would we improve with more time?
1. **Production Auth & Row-Level Security:** Replace the dummy HMAC cookie session with Supabase Auth (`auth.uid()` + `app_metadata` role claims) and per-role Postgres RLS policies.
2. **Employee Self-Reflections:** Let employees submit a 2-minute monthly self-check-in before the manager scores, giving both the manager and Gemini richer context for 1:1s.
3. **Manager Calibration Analytics:** Track scoring variance across multiple managers to detect leniency/severity bias across departments.
4. **Automated Check-In Cadence:** Add scheduled monthly reminders (`pg_cron` / Slack webhook) for pending reviews and automatic Team Pulse generation once all 20 reviews are complete.
