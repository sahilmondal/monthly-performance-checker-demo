import type { ReactNode } from "react";
import { PublicHeader } from "@/components/brand/public-header";

export default function LoginLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        {children}
      </main>
      <footer className="border-t border-border">
        <p className="mx-auto w-full max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
          Crystal People demo — accounts are seeded for evaluation. Use one-click sign-in or the
          shared demo passcode shown on each portal.
        </p>
      </footer>
    </div>
  );
}
