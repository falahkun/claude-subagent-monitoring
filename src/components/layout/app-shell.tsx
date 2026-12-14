"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronRight,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Radio,
  ShieldCheck,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/utils/cn";
import { initials } from "@/utils/format";
import { Logo } from "@/components/ui/logo";
import { Badge } from "@/components/ui/badge";
import { useProjects } from "@/features/projects/hooks/use-projects";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

function SidebarContent({
  user,
  onNavigate,
}: {
  user: SessionUser;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = useProjects();
  const projects = data?.projects ?? [];
  const isAdmin = user.role === "admin";

  const nav = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    ...(isAdmin
      ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
      : []),
  ];

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-20 items-center justify-between border-b border-line px-5">
        <Link href="/dashboard" onClick={onNavigate} aria-label="Dashboard">
          <Logo />
        </Link>
        <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-lime">
          <span className="size-1.5 animate-blink bg-lime" /> live
        </span>
      </div>

      <nav className="px-3 py-5" aria-label="Main">
        <p className="px-2 font-mono text-[8px] uppercase tracking-[0.2em] text-dim">
          workspace
        </p>
        <div className="mt-2 space-y-1">
          {nav.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group flex items-center gap-3 border border-transparent px-2.5 py-2.5 font-mono text-[11px] transition",
                  active
                    ? "border-line bg-surface-2 text-fog"
                    : "text-muted hover:bg-surface/60 hover:text-fog",
                )}
              >
                <item.icon
                  className={cn(
                    "size-4",
                    active ? "text-lime" : "text-dim group-hover:text-muted",
                  )}
                />
                <span className="flex-1">{item.label}</span>
                {active && <span className="size-1.5 bg-lime" />}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="flex min-h-0 flex-1 flex-col px-3 pb-4">
        <div className="flex items-center justify-between px-2">
          <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-dim">
            stations
          </p>
          <Link
            href="/dashboard"
            onClick={onNavigate}
            className="border border-line bg-surface-2 p-1 text-muted transition hover:border-lime/40 hover:text-lime"
            aria-label="New station"
          >
            <Plus className="size-3" />
          </Link>
        </div>
        <div className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
          {projects.length === 0 && (
            <p className="border border-dashed border-line px-2.5 py-3 font-mono text-[9px] leading-4 text-dim">
              No stations yet.
              <br />
              Create one from the overview.
            </p>
          )}
          {projects.slice(0, 8).map((project) => {
            const active = pathname === `/projects/${project.id}`;
            return (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                onClick={onNavigate}
                className={cn(
                  "group flex items-center gap-2 border border-transparent px-2.5 py-2 font-mono text-[10px] transition",
                  active
                    ? "border-line bg-surface-2 text-fog"
                    : "text-muted hover:bg-surface/60 hover:text-fog",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 shrink-0",
                    project.onlineAgentCount > 0
                      ? "animate-blink bg-lime"
                      : "bg-dim",
                  )}
                />
                <span className="flex-1 truncate">{project.name}</span>
                {project.openTaskCount > 0 && (
                  <span className="text-[8px] text-dim">
                    {project.openTaskCount}
                  </span>
                )}
                <ChevronRight className="size-3 opacity-0 transition group-hover:opacity-60" />
              </Link>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2.5 border border-line bg-ink-950/40 p-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center border border-line bg-surface-2 font-pixel text-[8px] text-lime">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-[11px] font-bold text-fog">
              {user.name}
            </p>
            <p className="truncate font-mono text-[8px] text-dim">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="p-1.5 text-dim transition hover:text-coral"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between px-1">
          <Badge tone={isAdmin ? "amber" : "neutral"}>
            <CircleUserRound className="size-2.5" />
            {user.role}
          </Badge>
          <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
            <Radio className="mr-1 inline size-2.5 text-lime" />
            api online
          </span>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line bg-ink-900/95 lg:block">
        <SidebarContent user={user} />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-ink-950/90 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="border border-line bg-surface p-2 text-muted"
          aria-label="Open navigation"
        >
          <Menu className="size-5" />
        </button>
        <Link href="/dashboard" aria-label="Dashboard">
          <Logo compact />
        </Link>
        <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-lime">
          <span className="size-1.5 animate-blink bg-lime" /> live
        </span>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation overlay"
          />
          <div className="absolute inset-y-0 left-0 w-[286px] border-r border-line bg-ink-900">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-5 z-10 border border-line bg-surface p-1.5 text-muted"
              aria-label="Close navigation"
            >
              <X className="size-4" />
            </button>
            <SidebarContent
              user={user}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <div className="relative min-h-screen">
          <div className="pointer-events-none fixed inset-0 dot-grid opacity-[0.18]" />
          <main id="main" className="relative">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
