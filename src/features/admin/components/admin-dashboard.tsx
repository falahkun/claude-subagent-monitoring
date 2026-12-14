"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  FolderKanban,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { apiGet } from "@/services/http";
import { endpoints } from "@/services/endpoints";
import { formatDate, relativeTime } from "@/utils/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import type { AdminOverview } from "@/features/admin/types";

function Stat({
  label,
  value,
  detail,
  icon,
  tone,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <div className="border border-line bg-surface/70 p-3.5">
      <div className="flex items-start justify-between">
        <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-dim">
          {label}
        </p>
        <span className={cn("border border-line bg-ink-950/60 p-1.5", tone)}>
          {icon}
        </span>
      </div>
      <p className="mt-2.5 text-[26px] font-bold leading-none tracking-[-0.04em] text-fog">
        {value}
      </p>
      <p className="mt-1.5 font-mono text-[8px] text-dim">{detail}</p>
    </div>
  );
}

export function AdminDashboard({ initialData }: { initialData: AdminOverview }) {
  const [view, setView] = useState<"users" | "projects">("users");
  const [query, setQuery] = useState("");
  const { data, isFetching, refetch } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => apiGet<AdminOverview>(endpoints.adminOverview),
    initialData,
    initialDataUpdatedAt: Date.now(),
    refetchInterval: 60_000,
  });

  const overview = data ?? initialData;
  const filteredUsers = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return overview.users;
    return overview.users.filter(
      (user) =>
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term),
    );
  }, [overview.users, query]);

  const filteredProjects = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return overview.projects;
    return overview.projects.filter(
      (project) =>
        project.name.toLowerCase().includes(term) ||
        project.ownerEmail.toLowerCase().includes(term),
    );
  }, [overview.projects, query]);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-amber">
            <ShieldCheck className="size-3.5" /> admin control
          </div>
          <h1 className="mt-2 text-[32px] font-bold leading-none tracking-[-0.04em] text-fog sm:text-[38px]">
            Station network
          </h1>
          <p className="mt-2 max-w-xl font-mono text-[10px] leading-5 text-muted">
            Usage across every tenant. Read-only by policy: admins can inspect
            project activity, never project secrets.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => void refetch()}
          loading={isFetching}
          icon={<RefreshCw className="size-3.5" />}
        >
          Refresh
        </Button>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <Stat
          label="Users"
          value={overview.totals.users}
          detail="registered accounts"
          icon={<Users className="size-4 text-violet" />}
          tone="text-violet"
        />
        <Stat
          label="Stations"
          value={overview.totals.projects}
          detail="across all tenants"
          icon={<FolderKanban className="size-4 text-lime" />}
          tone="text-lime"
        />
        <Stat
          label="Agents"
          value={overview.totals.agents}
          detail="connected sessions"
          icon={<Bot className="size-4 text-cyan" />}
          tone="text-cyan"
        />
        <Stat
          label="Tasks"
          value={overview.totals.tasks}
          detail={`${overview.totals.doneTasks} completed`}
          icon={<CheckCircle2 className="size-4 text-amber" />}
          tone="text-amber"
        />
        <Stat
          label="Active 7d"
          value={overview.totals.activeUsers7d}
          detail="users with activity"
          icon={<Activity className="size-4 text-coral" />}
          tone="text-coral"
        />
        <Stat
          label="Done rate"
          value={
            overview.totals.tasks
              ? `${Math.round(
                  (overview.totals.doneTasks / overview.totals.tasks) * 100,
                )}%`
              : "0%"
          }
          detail="all tasks"
          icon={<CheckCircle2 className="size-4 text-lime" />}
          tone="text-lime"
        />
      </div>

      <div className="mt-6 border border-line bg-surface/70">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5">
          <div className="flex items-center gap-1">
            {(["users", "projects"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setView(item)}
                className={cn(
                  "border px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] transition",
                  view === item
                    ? "border-lime/50 bg-lime/10 text-lime"
                    : "border-transparent text-muted hover:text-fog",
                )}
              >
                {item} {view === item ? `(${(item === "users" ? filteredUsers : filteredProjects).length})` : ""}
              </button>
            ))}
          </div>
          <div className="relative w-full max-w-[260px]">
            <Search className="absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-dim" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="filter by name or email"
              className="h-8 pl-8 font-mono text-[10px]"
              aria-label="Filter admin table"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {view === "users" ? (
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-ink-950/40 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
                  <th className="px-3 py-2 font-normal">User</th>
                  <th className="px-3 py-2 font-normal">Role</th>
                  <th className="px-3 py-2 text-right font-normal">Stations</th>
                  <th className="px-3 py-2 text-right font-normal">Tasks</th>
                  <th className="px-3 py-2 text-right font-normal">Done</th>
                  <th className="px-3 py-2 text-right font-normal">Agents</th>
                  <th className="px-3 py-2 text-right font-normal">7d events</th>
                  <th className="px-3 py-2 text-right font-normal">Last seen</th>
                  <th className="px-3 py-2 font-normal">Joined</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-line/70 font-mono text-[10px] text-muted transition hover:bg-surface-2/50"
                  >
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-fog">{user.name}</p>
                      <p className="text-[8px] text-dim">{user.email}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={user.role === "admin" ? "amber" : "neutral"}>
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">{user.projectCount}</td>
                    <td className="px-3 py-2.5 text-right">{user.taskCount}</td>
                    <td className="px-3 py-2.5 text-right text-lime">
                      {user.doneCount}
                    </td>
                    <td className="px-3 py-2.5 text-right">{user.agentCount}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span
                        className={cn(
                          "inline-block border px-1.5 py-0.5 text-[8px]",
                          user.activityCount7d > 0
                            ? "border-lime/40 bg-lime/10 text-lime"
                            : "border-line text-dim",
                        )}
                      >
                        {user.activityCount7d}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right text-[9px]" suppressHydrationWarning>
                      {user.lastActivityAt
                        ? relativeTime(user.lastActivityAt)
                        : "never"}
                    </td>
                    <td className="px-3 py-2.5 text-[9px] text-dim">
                      {formatDate(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-ink-950/40 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
                  <th className="px-3 py-2 font-normal">Station</th>
                  <th className="px-3 py-2 font-normal">Owner</th>
                  <th className="px-3 py-2 text-right font-normal">Tasks</th>
                  <th className="px-3 py-2 text-right font-normal">Done</th>
                  <th className="px-3 py-2 text-right font-normal">Agents</th>
                  <th className="px-3 py-2 text-right font-normal">Last activity</th>
                  <th className="px-3 py-2 font-normal">Created</th>
                  <th className="px-3 py-2 font-normal" />
                </tr>
              </thead>
              <tbody>
                {filteredProjects.map((project) => (
                  <tr
                    key={project.id}
                    className="border-b border-line/70 font-mono text-[10px] text-muted transition hover:bg-surface-2/50"
                  >
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-fog">{project.name}</p>
                      <p className="text-[8px] text-dim">
                        {project.id.slice(0, 8)}…
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-fog">{project.ownerName}</p>
                      <p className="text-[8px] text-dim">{project.ownerEmail}</p>
                    </td>
                    <td className="px-3 py-2.5 text-right">{project.taskCount}</td>
                    <td className="px-3 py-2.5 text-right text-lime">
                      {project.doneCount}
                    </td>
                    <td className="px-3 py-2.5 text-right">{project.agentCount}</td>
                    <td className="px-3 py-2.5 text-right text-[9px]" suppressHydrationWarning>
                      {project.lastActivityAt
                        ? relativeTime(project.lastActivityAt)
                        : "never"}
                    </td>
                    <td className="px-3 py-2.5 text-[9px] text-dim">
                      {formatDate(project.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link
                        href={`/projects/${project.id}`}
                        className="inline-flex items-center gap-1 border border-line bg-ink-950/50 px-1.5 py-1 text-[8px] uppercase tracking-[0.1em] text-muted transition hover:border-lime/40 hover:text-lime"
                      >
                        view <ArrowUpRight className="size-2.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {((view === "users" && filteredUsers.length === 0) ||
            (view === "projects" && filteredProjects.length === 0)) && (
            <p className="px-4 py-10 text-center font-mono text-[10px] text-dim">
              Nothing matches that filter.
            </p>
          )}
        </div>
      </div>

      <p className="mt-3 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
        admin view · secrets are never exposed · actions are read-only
      </p>
    </div>
  );
}
