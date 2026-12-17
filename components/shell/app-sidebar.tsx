"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ChartLineData01Icon,
  DashboardSquare01Icon,
  ListViewIcon,
  Logout01Icon,
  UserGroupIcon,
  UserSwitchIcon,
} from "@hugeicons/core-free-icons";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CrystalLogo } from "@/components/brand/crystal-logo";
import { CRYSTAL_SPRING } from "@/components/motion/primitives";
import type { SessionUserLite } from "@/components/shared/api-client";
import { cn } from "@/lib/utils";

type NavItem = {
  title: string;
  href: string;
  icon: typeof DashboardSquare01Icon;
};

const MANAGER_NAV: NavItem[] = [
  {
    title: "Review Studio",
    href: "/manager",
    icon: DashboardSquare01Icon,
  },
  { title: "Team Directory", href: "/manager/team", icon: UserGroupIcon },
  { title: "Team Insights", href: "/manager/insights", icon: ChartLineData01Icon },
];

const EMPLOYEE_NAV: NavItem[] = [
  { title: "Overview", href: "/employee", icon: DashboardSquare01Icon },
  { title: "Feedback Timeline", href: "/employee/timeline", icon: ListViewIcon },
  { title: "Growth Brief", href: "/employee/growth", icon: ChartLineData01Icon },
];

export function AppSidebar({
  session,
  ...props
}: React.ComponentProps<typeof Sidebar> & { session: SessionUserLite }) {
  const pathname = usePathname() ?? "";
  const [signingOut, setSigningOut] = React.useState(false);
  const isManager = session.role === "manager";
  const nav = isManager ? MANAGER_NAV : EMPLOYEE_NAV;
  const groupLabel = isManager ? "Workspace" : "My Performance";
  const switchHref = isManager ? "/login/employee?switch=1" : "/login/manager?switch=1";
  const switchLabel = isManager ? "Switch to employee view" : "Switch to manager view";

  React.useEffect(() => {
    return () => {
      setSigningOut(false);
    };
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
    } catch {
      // Cookie clearing is best-effort on the client; always leave the shell.
    } finally {
      // Full navigation clears Next 16 <Activity> and Router Cache state on sign-out.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    }
  };

  return (
    <Sidebar variant="sidebar" collapsible="icon" {...props}>
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href={isManager ? "/manager" : "/employee"} />}
              className="hover:bg-transparent"
            >
              <CrystalLogo />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
          <SidebarMenu>
            {nav.map((item) => {
              const active =
                item.href === "/manager" || item.href === "/employee"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <SidebarMenuItem key={item.href} className="relative">
                  {active ? (
                    <motion.span
                      layoutId="sidebar-active-rail"
                      transition={CRYSTAL_SPRING}
                      aria-hidden
                      className="absolute top-1.5 bottom-1.5 left-0 z-10 w-0.5 rounded-full bg-primary group-data-[collapsible=icon]:hidden"
                    />
                  ) : null}
                  <SidebarMenuButton
                    isActive={active}
                    render={<Link href={item.href} />}
                    tooltip={item.title}
                  >
                    <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-3">
        <div className="flex items-center gap-2.5 px-1 group-data-[collapsible=icon]:hidden">
          <Avatar size="lg" className="bg-primary/10">
            <AvatarFallback className="bg-primary/10 font-semibold text-primary">
              {session.avatarInitials}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-sm font-medium text-sidebar-foreground">
              {session.name}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {session.jobTitle ?? session.department}
            </span>
          </div>
        </div>
        <div className="mt-2 grid gap-1 group-data-[collapsible=icon]:hidden">
          <Button
            variant="ghost"
            size="sm"
            className="justify-start"
            render={<Link href={switchHref} />}
          >
            <HugeiconsIcon icon={UserSwitchIcon} strokeWidth={2} />
            {switchLabel}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start text-muted-foreground hover:text-foreground"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
            {signingOut ? "Signing out…" : "Sign out"}
          </Button>
        </div>
        <div className="hidden group-data-[collapsible=icon]:grid group-data-[collapsible=icon]:place-items-center">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Sign out"
          >
            <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
          </Button>
        </div>
        <p
          className={cn(
            "px-1 pt-2 text-[0.68rem] leading-snug text-muted-foreground group-data-[collapsible=icon]:hidden",
          )}
        >
          {isManager
            ? "Operations Manager · Cold Chain Ops"
            : `${session.department}`}
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
