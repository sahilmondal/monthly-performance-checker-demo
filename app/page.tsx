import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { PublicHeader } from "@/components/brand/public-header";
import { CrystalLogo } from "@/components/brand/crystal-logo";
import { HeroInteractivePreview } from "@/components/landing/hero-interactive-preview";
import {
  KineticDisciplineRibbon,
  MonthlyRhythmStage,
  WorkspaceBentoShowcase,
} from "@/components/landing/landing-sections";
import { HeroReveal, ScrollReveal } from "@/components/motion/primitives";

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-1 flex-col overflow-x-hidden bg-background">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/80">
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 right-0 -z-10 h-[34rem] w-[48rem] translate-x-1/4 -translate-y-1/4 rounded-full bg-primary/[0.06] blur-3xl"
          />

          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-8 sm:py-24 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-28">
            <HeroReveal className="max-w-xl">
              <h1 className="font-heading text-[2.25rem] leading-[1.06] font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem]">
                Fair scores, useful feedback, every single month.
              </h1>

              <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
                Crystal People brings structured monthly check-ins to operational teams.
                Score Output Quality, Attendance, and Teamwork in minutes, back every
                rating with thoughtful notes, and share a transparent growth timeline.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <Button
                  size="lg"
                  className="h-11 w-full px-5 sm:w-auto"
                  render={<Link href="/login/manager" />}
                >
                  Enter Manager Portal
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 w-full px-5 sm:w-auto"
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

        {/* Kinetic discipline ribbon */}
        <KineticDisciplineRibbon />

        {/* Interactive 3-stage monthly workflow */}
        <MonthlyRhythmStage />

        {/* Asymmetric workspace bento + 1–5 rubric explorer */}
        <WorkspaceBentoShowcase />

        {/* Editorial closing band */}
        <section className="relative overflow-hidden" aria-label="Get started">
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-72 w-[42rem] -translate-x-1/2 translate-y-1/2 rounded-full bg-primary/[0.06] blur-3xl"
          />
          <div className="mx-auto w-full max-w-4xl px-4 py-20 text-center sm:px-8 sm:py-28">
            <ScrollReveal>
              <h2 className="font-heading text-3xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">
                Every month, crystal clear.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Start scoring your team or inspect an employee timeline in seconds.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap sm:gap-3.5">
                <Button
                  size="lg"
                  className="h-11 w-full px-6 sm:w-auto"
                  render={<Link href="/login/manager" />}
                >
                  Manager sign-in
                  <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-11 w-full px-6 sm:w-auto"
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
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-8">
          <CrystalLogo />
          <p>Crystal People. Monthly performance check-ins for Crystal Group.</p>
        </div>
      </footer>
    </div>
  );
}
