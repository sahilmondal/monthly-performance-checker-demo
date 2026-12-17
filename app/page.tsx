import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ListViewIcon,
  SparklesIcon,
  TaskDone01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { PublicHeader } from "@/components/brand/public-header";
import { CrystalLogo } from "@/components/brand/crystal-logo";
import { HeroInteractivePreview } from "@/components/landing/hero-interactive-preview";
import { HeroReveal } from "@/components/motion/primitives";

const CAPABILITIES = [
  {
    icon: TaskDone01Icon,
    title: "Structured monthly scoring",
    body: "One consistent 1–5 rubric across Output Quality, Attendance, and Teamwork for all 20 team members, paired with a mandatory written note.",
  },
  {
    icon: SparklesIcon,
    title: "Gemini review coaching",
    body: "Turn shorthand shift notes into constructive feedback, catch score–comment mismatches before saving, and spot who needs a 1:1 with Team Pulse.",
  },
  {
    icon: ListViewIcon,
    title: "A timeline employees trust",
    body: "Every monthly check-in stays readable in one chronological record — scores, dimension meters, timestamps, and 30-day growth goals.",
  },
];

const CADENCE = [
  {
    label: "1. Score & draft",
    title: "Run the monthly check-in",
    body: "Priya selects each team member, sets 1–5 scores, and uses Gemini Copilot when shorthand notes need polishing.",
  },
  {
    label: "2. Align before saving",
    title: "Catch score–comment drift",
    body: "An automatic alignment check verifies the written note actually explains any low or declining dimension score.",
  },
  {
    label: "3. Track & grow",
    title: "Share clear next steps",
    body: "Employees see their full score trajectory on a clean timeline alongside three personalized 30-day micro-goals.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14 lg:py-20">
            <HeroReveal className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/45 px-3 py-1 text-xs text-muted-foreground">
                <span className="size-1.5 rounded-full bg-score-exceptional" aria-hidden />
                Crystal Group · Cold Chain Operations · 20-person team
              </div>

              <h1 className="mt-5 font-heading text-4xl leading-[1.06] font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem]">
                Fair scores, useful feedback, every single month.
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
                Crystal People gives operations managers and cold-chain staff one shared
                rhythm: score Output Quality, Attendance, and Teamwork in minutes, back every
                rating with a real note, and hand each employee a clear growth timeline.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Button size="lg" render={<Link href="/login/manager" />}>
                  Enter Manager Portal
                </Button>
                <Button variant="outline" size="lg" render={<Link href="/login/employee" />}>
                  View Employee Timeline
                </Button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-border/80 bg-muted/35 px-3.5 py-2.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Quick testing enabled:</span>
                <span>
                  1-click persona sign-ins are active on both portals (or use passcode{" "}
                  <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[0.72rem] text-foreground">
                    crystal2026
                  </code>
                  ).
                </span>
              </div>
            </HeroReveal>

            <HeroReveal delay={0.1} className="relative min-w-0">
              <div
                aria-hidden
                className="crystal-grid-surface pointer-events-none absolute -inset-6 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_78%)]"
              />
              <HeroInteractivePreview />
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Live interactive check-in — try adjusting scores or switching to Employee view.
              </p>
            </HeroReveal>
          </div>
        </section>

        {/* Capabilities */}
        <section className="border-b border-border" aria-label="Core capabilities">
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
                  <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted/50 text-primary">
                    <HugeiconsIcon icon={cap.icon} strokeWidth={1.8} className="size-4.5" />
                  </div>
                  <h2 className="mt-3.5 font-heading text-base font-semibold text-foreground">
                    {cap.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{cap.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Monthly cadence */}
        <section aria-label="Monthly check-in cadence">
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-lg">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                  How a monthly cycle runs
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  One row per employee per month in Supabase Postgres, so trends, alignment
                  checks, and Gemini briefs always stay grounded in real records.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                14 / 20 December reviews seeded · 6 ready to score
              </span>
            </div>

            <ol className="mt-8 grid gap-6 sm:grid-cols-3">
              {CADENCE.map((step) => (
                <li
                  key={step.title}
                  className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/35"
                >
                  <p className="font-mono text-xs font-medium tabular-nums text-primary">
                    {step.label}
                  </p>
                  <h3 className="mt-2 font-heading text-base font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>

            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-muted/35 px-5 py-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-heading text-base font-semibold text-foreground">
                  Ready to explore December check-ins?
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Use 1-click quick sign-in on either portal to test Manager scoring or Employee timelines right away.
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
            Crystal Group · Cold Chain Solutions — internal hiring prototype, 2026. Data
            persisted to Supabase Postgres via Drizzle ORM.
          </p>
        </div>
      </footer>
    </div>
  );
}
