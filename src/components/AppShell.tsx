"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  Shield,
  SlidersHorizontal,
  User,
  Users,
  X,
} from "lucide-react";
import { CoinEmblem, GrowthSparkEmblem } from "@/components/AppIcons";
import { cn } from "@/lib/utils";

export interface AppShellUser {
  id: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  level: string;
  xp: number;
  coins: number;
  hideIdentity: boolean;
  githubUsername: string | null;
}

interface AppShellProps {
  user: AppShellUser;
  heading?: string;
  subheading?: string;
  children: React.ReactNode;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const emptySubscribe = () => () => {};

export function AppShell({
  user,
  heading,
  subheading = "Let's connect, learn, and ship something real today.",
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const greeting = React.useSyncExternalStore(
    emptySubscribe,
    getTimeGreeting,
    () => "Welcome back"
  );

  const navItems = [
    {
      label: "Overview",
      href: "/dashboard",
      icon: LayoutGrid,
      accentClass: "text-accent",
      activeBg: "bg-accent/12 border-accent/40 text-ink",
    },
    {
      label: "Communities",
      href: "/communities",
      icon: Users,
      accentClass: "text-[#4f8ef7]",
      activeBg: "bg-[#4f8ef7]/12 border-[#4f8ef7]/40 text-ink",
    },
    {
      label: "Issue Discovery",
      href: "/discover",
      icon: Compass,
      accentClass: "text-accent-warm",
      activeBg: "bg-accent-warm/12 border-accent-warm/40 text-ink",
    },
    {
      label: "My Profile",
      href: `/u/${user.id}`,
      icon: User,
      accentClass: "text-accent-emerald",
      activeBg: "bg-accent-emerald/12 border-accent-emerald/40 text-ink",
    },
    {
      label: "Edit Stack",
      href: "/onboarding?edit=1",
      icon: SlidersHorizontal,
      accentClass: "text-accent-warm",
      activeBg: "bg-accent-warm/12 border-accent-warm/40 text-ink",
    },
    {
      label: "Privacy & Settings",
      href: "/settings",
      icon: Settings,
      accentClass: "text-ink-secondary",
      activeBg: "bg-surface-elevated border-border-strong text-ink",
    },
  ];

  const upcomingItems = [
    { label: "Help Forum", phase: "Phase 5", icon: MessageSquareText },
  ];

  const initials = user.displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand + Mobile Close */}
        <div className="mb-5 flex items-center justify-between px-1">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/50 bg-accent/15 font-mono text-xs font-bold text-accent">
              DW
            </span>
            <span className="font-display text-base font-semibold tracking-tight text-ink">
              DevWeave
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-ink-muted hover:text-ink lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* User Card */}
        <Link
          href={`/u/${user.id}`}
          onClick={() => setMobileOpen(false)}
          className="mb-5 flex items-center gap-3 rounded-2xl border border-border bg-surface-subtle p-3 transition-colors hover:border-border-strong"
        >
          {user.avatarUrl && !user.hideIdentity ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              className="h-10 w-10 rounded-xl border border-border-strong object-cover"
            />
          ) : (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-accent-emerald/40 bg-accent-emerald/15 font-display text-xs font-semibold text-accent-emerald">
              {user.hideIdentity ? "AN" : initials || "DW"}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-ink">
              {user.displayName}
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {user.githubUsername ? `@${user.githubUsername}` : user.email}
            </p>
            <span className="mt-0.5 inline-block font-mono text-[10px] font-medium text-accent">
              {user.level}
            </span>
          </div>
        </Link>

        {/* Primary Navigation */}
        <nav className="space-y-1.5" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href.split("?")[0]);
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? item.activeBg
                    : "border-transparent text-ink-secondary hover:bg-surface-elevated hover:text-ink"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", item.accentClass)} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Upcoming Phases Preview */}
        <div className="mt-5 border-t border-border pt-4">
          <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            Upcoming Modules
          </p>
          <div className="space-y-1">
            {upcomingItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs text-ink-muted"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </span>
                  <span className="rounded-md border border-border bg-bg px-1.5 py-0.5 font-mono text-[9px] uppercase">
                    {item.phase}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Coins Card + Sign Out */}
      <div className="space-y-3 pt-4">
        <div className="rounded-2xl border border-accent-warm/35 bg-gradient-to-br from-accent-warm/15 via-surface to-surface p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-secondary">
              Total Coins
            </span>
            <CoinEmblem className="h-6 w-6" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold tabular-nums text-ink">
              {user.coins}
            </span>
            <span className="font-mono text-[11px] text-accent-warm">
              {user.xp} XP
            </span>
          </div>
        </div>

        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface-elevated py-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-accent-rose/60 hover:text-ink"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );

  const firstName = user.displayName.split(" ")[0] || user.displayName;

  return (
    <div className="min-h-screen bg-bg text-ink flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 border-r border-border bg-surface h-full overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Workspace Top Bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-border-strong bg-surface p-2 text-ink-secondary hover:text-ink lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
                  {heading ?? `${greeting}, ${firstName}`}
                </h1>
                <p className="truncate text-xs text-ink-muted">{subheading}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/settings"
                className="hidden items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-accent-emerald sm:inline-flex"
              >
                <Shield
                  className={cn(
                    "h-3.5 w-3.5",
                    user.hideIdentity ? "text-accent-emerald" : "text-ink-muted"
                  )}
                />
                <span>{user.hideIdentity ? "Identity Hidden" : "Public Profile"}</span>
              </Link>

              <div className="inline-flex items-center gap-2 rounded-xl border border-accent/35 bg-accent/10 px-3 py-1.5">
                <GrowthSparkEmblem className="h-4 w-4" />
                <span className="font-mono text-xs font-semibold tabular-nums text-accent">
                  {user.xp} XP
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
