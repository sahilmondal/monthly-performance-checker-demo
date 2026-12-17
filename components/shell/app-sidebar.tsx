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
  SidebarRail,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
    <Sidebar variant="sidebar" collapsible="icon" expandOnHover {...props}>
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3 py-0 group-data-[collapsible=icon]:px-0">
        <SidebarMenu className="group-data-[collapsible=icon]:items-center">
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href={isManager ? "/manager" : "/employee"} />}
              tooltip="Crystal People"
              className="hover:bg-transparent group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:p-0!"
            >
              <CrystalLogo compactOnCollapse />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="group-data-[collapsible=icon]:px-2">
          <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
          <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
            {nav.map((item) => {
              const active =
                item.href === "/manager" || item.href === "/employee"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <SidebarMenuItem key={item.href} className="relative w-full group-data-[collapsible=icon]:w-auto">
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
                    className="group-data-[collapsible=icon]:size-9! group-data-[collapsible=icon]:justify-center! group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:data-active:bg-primary/12 group-data-[collapsible=icon]:data-active:text-primary"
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

      <SidebarFooter className="border-t border-sidebar-border px-3 py-3 group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:py-3">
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

        {/* Slim icon-rail footer */}
        <div className="hidden group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-1.5">
          <Tooltip>
            <TooltipTrigger
              render={
                <div className="flex size-9 items-center justify-center rounded-md">
                  <Avatar size="sm" className="bg-primary/10">
                    <AvatarFallback className="bg-primary/10 text-[0.7rem] font-semibold text-primary">
                      {session.avatarInitials}
                    </AvatarFallback>
                  </Avatar>
                </div>
              }
            />
            <TooltipContent side="right">
              {session.name} · {session.department}
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-9 text-muted-foreground hover:text-foreground"
                  render={<Link href={switchHref} />}
                  aria-label={switchLabel}
                >
                  <HugeiconsIcon icon={UserSwitchIcon} strokeWidth={2} />
                </Button>
              }
            />
            <TooltipContent side="right">{switchLabel}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-9 text-muted-foreground hover:text-foreground"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  aria-label="Sign out"
                >
                  <HugeiconsIcon icon={Logout01Icon} strokeWidth={2} />
                </Button>
              }
            />
            <TooltipContent side="right">
              {signingOut ? "Signing out…" : "Sign out"}
            </TooltipContent>
          </Tooltip>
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
      <SidebarRail />
    </Sidebar>
  );
}
