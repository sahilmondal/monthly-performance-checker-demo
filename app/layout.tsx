import type { Metadata } from "next";
import { Geist_Mono, Inter, Raleway } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MotionProvider } from "@/components/motion/primitives";

const ralewayHeading = Raleway({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Crystal People — Monthly Performance Check-ins",
    template: "%s · Crystal People",
  },
  description:
    "Monthly performance check-ins for Crystal Group's cold-chain team. Score Output Quality, Attendance, and Teamwork with Gemini review coaching and clear employee feedback timelines.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        inter.variable,
        ralewayHeading.variable,
        geistMono.variable,
        "font-sans",
      )}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <MotionProvider>
          <TooltipProvider delay={300}>{children}</TooltipProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
