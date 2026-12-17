import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { PublicHeader } from "@/components/brand/public-header";
import { CrystalLogo } from "@/components/brand/crystal-logo";
import { HeroInteractivePreview } from "@/components/landing/hero-interactive-preview";
import {
  AlignmentIllustration,
  CalibrationIllustration,
  TrajectoryIllustration,
} from "@/components/landing/landing-illustrations";
import { HeroReveal, ScrollReveal } from "@/components/motion/primitives";

const PILLARS = [
  {
    illustration: CalibrationIllustration,
    title: "Calibrated monthly scoring",
    body: "Evaluate Output Quality, Attendance, and Teamwork on a clear 1–5 scale, keeping expectations consistent across every department.",
  },
  {
    illustration: AlignmentIllustration,
    title: "AI drafting and alignment",
    body: "Turn rough shift notes into constructive feedback and catch score–comment mismatches before a review is published.",
  },
  {
    illustration: TrajectoryIllustration,
    title: "A timeline people trust",
    body: "Give every team member a readable chronological record of their scores, manager notes, and focused 30-day growth goals.",
  },
];

const WORKSPACES = [
  {
    title: "For operations managers",
    description:
      "Run monthly check-ins across your roster without spreadsheets or scattered notes.",
    points: [
      "Side-by-side roster status with instant search and department filters",
      "One-click AI feedback drafting from rough shift observations",
      "Team Pulse analytics highlighting trends and 1:1 follow-up priorities",
    ],
    cta: "Enter Manager Portal",
    href: "/login/manager",
    primary: true,
  },
  {
    title: "For team members",
    description:
      "Understand how you are progressing each month and what to focus on next.",
    points: [
      "Full monthly score trajectory across all three performance dimensions",
      "Chronological feedback timeline with clear manager commentary",
      "Personalized Growth Brief with practical 30-day micro-goals",
    ],
    cta: "Open Employee Portal",
    href: "/login/employee",
    primary: false,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/80">
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 right-0 -z-10 h-[34rem] w-[48rem] translate-x-1/4 -translate-y-1/4 rounded-full bg-primary/[0.06] blur-3xl"
          />

          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-28">
            <HeroReveal className="max-w-xl">
              <h1 className="font-heading text-4xl leading-[1.05] font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem]">
                Fair scores, useful feedback, every single month.
              </h1>

              <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
                Crystal People brings structured monthly check-ins to operational teams.
                Score Output Quality, Attendance, and Teamwork in minutes, back every
                rating with thoughtful notes, and share a transparent growth timeline.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Button size="lg" className="h-11 px-5" render={<Link href="/login/manager" />}>
                  Enter Manager Portal
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 px-5"
                  render={<Link href="/login/employee" />}
                >
                  View Employee Timeline
                </Button>
              </div>
            </HeroReveal>

            <HeroReveal delay={0.12} className="relative min-w-0">
              <div
                aria-hidden
                className="crystal-grid-surface pointer-events-none absolute -inset-8 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_75%)]"
              />
              <HeroInteractivePreview />
            </HeroReveal>
          </div>
        </section>

        {/* Architectural Pillars with custom vector illustrations */}
        <section className="border-b border-border/80" aria-label="How Crystal People works">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
            <ScrollReveal className="max-w-xl">
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Built around a calm monthly rhythm
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                Every check-in pairs consistent scoring with written context, keeping
                managers aligned and employees clear on where they stand.
              </p>
            </ScrollReveal>

            <div className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-3 lg:gap-10">
              {PILLARS.map((pillar, i) => {
                const Illustration = pillar.illustration;
                return (
                  <ScrollReveal key={pillar.title} delay={i * 0.08} className="flex flex-col">
                    <div className="h-44 overflow-hidden rounded-2xl border border-border/80 bg-muted/25 p-3">
                      <Illustration />
                    </div>
                    <h3 className="mt-6 font-heading text-lg font-semibold tracking-tight text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {pillar.body}
                    </p>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Two Perspectives */}
        <section
          className="border-b border-border/80 bg-muted/20"
          aria-label="Portals for managers and employees"
        >
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
            <ScrollReveal className="max-w-xl">
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Two focused workspaces, one shared record
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                Managers get speed and team-wide clarity. Employees get an honest timeline
                and practical next steps.
              </p>
            </ScrollReveal>

            <div className="mt-12 grid gap-6 lg:grid-cols-2 lg:gap-8">
              {WORKSPACES.map((space, i) => (
                <ScrollReveal key={space.title} delay={i * 0.1}>
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-7 sm:p-9">
                    <div>
                      <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                        {space.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {space.description}
                      </p>

                      <ul className="mt-6 grid gap-3.5 border-t border-border pt-6">
                        {space.points.map((point) => (
                          <li
                            key={point}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/90"
                          >
                            <HugeiconsIcon
                              icon={CheckmarkCircle02Icon}
                              strokeWidth={2}
                              className="mt-0.5 size-4 shrink-0 text-primary"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8">
                      <Button
                        variant={space.primary ? "default" : "outline"}
                        size="lg"
                        className="h-10 px-4"
                        render={<Link href={space.href} />}
                      >
                        {space.cta}
                        <HugeiconsIcon
                          icon={ArrowRight01Icon}
                          strokeWidth={2}
                          data-icon="inline-end"
                        />
                      </Button>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Call to Action */}
        <section aria-label="Get started">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
            <ScrollReveal className="flex flex-col items-start justify-between gap-8 rounded-2xl border border-border bg-card p-8 sm:p-10 lg:flex-row lg:items-center lg:p-12">
              <div className="max-w-xl">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Start reviewing with clarity
                </h2>
                <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
                  Step into the Manager Portal to score your team or explore an employee
                  performance timeline directly.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button size="lg" className="h-11 px-5" render={<Link href="/login/manager" />}>
                  Manager sign-in
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 px-5"
                  render={<Link href="/login/employee" />}
                >
                  Employee sign-in
                </Button>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/80">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-8">
          <CrystalLogo />
          <p>Crystal People. Monthly performance check-ins for Crystal Group.</p>
        </div>
      </footer>
    </div>
  );
}
