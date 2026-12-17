import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ListViewIcon,
  SnowflakeIcon,
  SparklesIcon,
  TaskDone01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { PublicHeader } from "@/components/brand/public-header";
import { CrystalLogo } from "@/components/brand/crystal-logo";
import { HeroInteractivePreview } from "@/components/landing/hero-interactive-preview";

const CAPABILITIES = [
  {
    icon: TaskDone01Icon,
    title: "Structured monthly scoring",
    body: "One consistent 1–5 rubric — Output Quality, Attendance, Teamwork — for all 20 team members, with a written note on every check-in.",
  },
  {
    icon: SparklesIcon,
    title: "Gemini review coaching",
    body: "Draft feedback from rough notes, catch score–comment mismatches before saving, and get a Team Pulse Brief that flags who needs a 1:1.",
  },
  {
    icon: ListViewIcon,
    title: "A timeline employees trust",
    body: "Every month stays visible: scores, dimension meters, and the full manager comment in one clean chronological record.",
  },
];

const MONTH_STEPS = [
  {
    title: "Score the month",
    body: "Priya scores each team member across the three dimensions and writes feedback — with Gemini drafting help when notes are rough.",
  },
  {
    title: "Check alignment",
    body: "Before saving, an alignment check confirms the written feedback actually matches the numbers being recorded.",
  },
  {
    title: "Grow from feedback",
    body: "Each employee sees their trajectory and a Personal Growth Brief with three concrete 30-day goals for the next month.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-20">
            <div className="max-w-xl">
              <p className="flex items-center gap-2 text-sm font-medium text-primary">
                <HugeiconsIcon icon={SnowflakeIcon} strokeWidth={2} className="size-4" />
                Monthly performance check-ins for Crystal Group
              </p>
              <h1 className="mt-4 font-heading text-4xl leading-[1.08] font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]">
                Fair scores, useful feedback, every single month.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
                Crystal People gives Priya Sharma and the 20-person cold-chain team one shared
                rhythm: score Output Quality, Attendance, and Teamwork in minutes, back every
                number with a real note, and hand each person a clear record of how they are doing.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button size="lg" render={<Link href="/login/manager" />}>
                  Enter Manager Portal
                </Button>
                <Button variant="outline" size="lg" render={<Link href="/login/employee" />}>
                  View Employee Timeline
                </Button>
              </div>
              <p className="mt-5 font-mono text-xs tabular-nums text-muted-foreground">
                Demo sign-in is one click — no password to remember.
              </p>
            </div>

            <div className="min-w-0">
              <HeroInteractivePreview />
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Interactive preview — the real portals work exactly like this.
              </p>
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section className="border-b border-border" aria-label="What Crystal People does">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="grid sm:grid-cols-3">
              {CAPABILITIES.map((cap, i) => (
                <div
                  key={cap.title}
                  className={
                    "border-border py-8 pr-0 sm:px-6 sm:first:pl-0 sm:last:pr-0 " +
                    (i > 0 ? "border-t sm:border-t-0 sm:border-l" : "")
                  }
                >
                  <HugeiconsIcon icon={cap.icon} strokeWidth={1.8} className="size-5 text-primary" />
                  <h2 className="mt-3 font-heading text-base font-semibold text-foreground">{cap.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{cap.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How a month runs */}
        <section aria-label="How a month runs">
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
            <div className="max-w-lg">
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                How a month runs
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Three steps, repeated monthly. Everything is stored in Postgres, so trends and
                AI briefs always read from the real record.
              </p>
            </div>
            <ol className="mt-8 grid gap-6 sm:grid-cols-3">
              {MONTH_STEPS.map((step, i) => (
                <li key={step.title} className="border-t-2 border-foreground/80 pt-4">
                  <p className="font-mono text-xs tabular-nums text-muted-foreground">
                    Step {i + 1}
                  </p>
                  <h3 className="mt-2 font-heading text-base font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>

            <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-muted/40 px-5 py-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-heading text-base font-semibold text-foreground">
                  Ready to run December check-ins?
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Managers score the team; employees see their record and growth brief.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button render={<Link href="/login/manager" />}>Manager sign-in</Button>
                <Button variant="outline" render={<Link href="/login/employee" />}>
                  Employee sign-in
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <CrystalLogo />
          <p>
            Crystal Group · Cold Chain Solutions — internal hiring prototype, 2026. Monthly
            check-ins stored in Supabase Postgres.
          </p>
        </div>
      </footer>
    </div>
  );
}
