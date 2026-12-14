"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  CircleDot,
  FolderPlus,
  ListTodo,
  Plus,
  Radio,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";
import { greeting, relativeTime } from "@/utils/format";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";
import { ProjectCard } from "@/features/projects/components/project-card";
import type { DashboardActivity } from "@/features/dashboard/types";

function activityIcon(type: string) {
  if (type.includes("completed"))
    return <CheckCircle2 className="size-3.5 text-lime" />;
  if (type.includes("connected") || type.includes("reconnect"))
    return <Bot className="size-3.5 text-cyan" />;
  if (type.includes("started"))
    return <Activity className="size-3.5 text-amber" />;
  if (type.includes("key") || type.includes("project"))
    return <Sparkles className="size-3.5 text-violet" />;
  return <CircleDot className="size-3.5 text-muted" />;
}

function ActivityRow({ item }: { item: DashboardActivity }) {
  return (
    <li className="flex gap-3 border-b border-line/70 py-3 last:border-0">
      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center border border-line bg-ink-950/60">
        {activityIcon(item.type)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] leading-5 text-muted">
          {item.agentName && (
            <span className="font-bold text-fog">{item.agentName} </span>
          )}
          {item.message}
        </p>
        <div className="mt-0.5 flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.1em] text-dim">
          <Link
            href={`/projects/${item.projectId}`}
            className="truncate hover:text-lime"
          >
            {item.projectName}
          </Link>
          <span>·</span>
          <time dateTime={item.createdAt} suppressHydrationWarning>
            {relativeTime(item.createdAt)}
          </time>
        </div>
      </div>
    </li>
  );
}

function StatCard({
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
    <div className="relative border border-line bg-surface/70 p-4">
      <div className="flex items-start justify-between">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
          {label}
        </p>
        <span className={cn("border border-line bg-ink-950/60 p-1.5", tone)}>
          {icon}
        </span>
      </div>
      <p className="mt-3 text-[28px] font-bold leading-none tracking-[-0.04em] text-fog">
        {value}
      </p>
      <p className="mt-2 font-mono text-[9px] text-dim">{detail}</p>
    </div>
  );
}

export function DashboardHome({ name }: { name: string }) {
  const [createOpen, setCreateOpen] = useState(false);
  const { data, isLoading, isError, refetch, isFetching } = useDashboard();

  const projects = data?.projects ?? [];
  const totals = data?.totals;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-dim">
            <span className="size-1.5 animate-blink bg-lime" />
            station control
          </div>
          <h1 className="mt-3 text-[30px] font-bold leading-none tracking-[-0.04em] text-fog sm:text-[38px]">
            {greeting()},{" "}
            <span className="text-lime">{name.split(" ")[0]}.</span>
          </h1>
          <p className="mt-3 max-w-xl font-mono text-[11px] leading-5 text-muted">
            Your coding agents report here. Open a station to watch tasks move,
            or wire up a new session.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => void refetch()}
            loading={isFetching}
            icon={<RefreshCw className="size-3.5" />}
          >
            Refresh
          </Button>
          <Button
            onClick={() => setCreateOpen(true)}
            icon={<Plus className="size-4" />}
          >
            New station
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[124px]" />
          ))
        ) : (
          <>
            <StatCard
              label="Stations"
              value={totals?.projects ?? 0}
              detail={`${totals?.agents ?? 0} agents registered`}
              icon={<FolderPlus className="size-4 text-lime" />}
              tone="text-lime"
            />
            <StatCard
              label="On shift"
              value={totals?.onlineAgents ?? 0}
              detail="heartbeat under 2 minutes"
              icon={<Bot className="size-4 text-cyan" />}
              tone="text-cyan"
            />
            <StatCard
              label="Open tasks"
              value={totals?.openTasks ?? 0}
              detail="backlog + in progress + review"
              icon={<ListTodo className="size-4 text-amber" />}
              tone="text-amber"
            />
            <StatCard
              label="Completed"
              value={totals?.doneTasks ?? 0}
              detail={
                totals?.tasks
                  ? `${Math.round((totals.doneTasks / totals.tasks) * 100)}% of all tasks`
                  : "no tasks yet"
              }
              icon={<CheckCircle2 className="size-4 text-violet" />}
              tone="text-violet"
            />
          </>
        )}
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[1fr_340px]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-fog">
                Your stations
              </h2>
              <Badge tone="neutral">{projects.length}</Badge>
            </div>
            <Link
              href="/sign-in"
              className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-dim hover:text-fog sm:block"
            >
              manage access
            </Link>
          </div>

          {isError ? (
            <div className="border border-coral/30 bg-coral/5 p-6 text-center">
              <p className="font-mono text-[11px] text-coral">
                Could not load your stations.
              </p>
              <Button
                variant="secondary"
                className="mt-4"
                onClick={() => void refetch()}
              >
                Try again
              </Button>
            </div>
          ) : isLoading ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-[290px]" />
              <Skeleton className="h-[290px]" />
            </div>
          ) : projects.length === 0 ? (
            <div className="relative overflow-hidden border border-line bg-surface/60">
              <div className="grid items-center gap-4 p-6 sm:grid-cols-[160px_1fr] sm:p-8">
                <div className="relative flex items-end justify-center">
                  <Image
                    src="/sprites/cat/base-0.png"
                    alt="Pixel cat waiting for a desk"
                    width={284}
                    height={320}
                    unoptimized
                    priority
                    className="image-pixel w-[150px] animate-bob"
                  />
                </div>
                <div>
                  <Badge tone="lime">
                    <Radio className="size-2.5" /> empty floor
                  </Badge>
                  <h2 className="mt-4 text-2xl font-bold tracking-[-0.03em] text-fog">
                    Your first station is one click away.
                  </h2>
                  <p className="mt-2 max-w-md font-mono text-[11px] leading-6 text-muted">
                    Create a project, copy the bootstrap prompt into Claude
                    Code or Codex, and the cat will walk in.
                  </p>
                  <Button
                    className="mt-5"
                    onClick={() => setCreateOpen(true)}
                    icon={<FolderPlus className="size-4" />}
                  >
                    Create station
                  </Button>
                </div>
              </div>
              <div className="grid border-t border-line sm:grid-cols-3">
                {[
                  ["01", "Create", "name + scope"],
                  ["02", "Connect", "skill / MCP prompt"],
                  ["03", "Watch", "tasks + pixel floor"],
                ].map(([n, title, detail]) => (
                  <div
                    key={n}
                    className="border-b border-line px-4 py-3 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0"
                  >
                    <span className="font-pixel text-[8px] text-lime">{n}</span>
                    <p className="mt-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-fog">
                      {title}
                    </p>
                    <p className="mt-1 font-mono text-[9px] text-dim">{detail}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="group flex min-h-[120px] flex-col items-center justify-center gap-3 border border-dashed border-line bg-surface/30 p-4 font-mono text-[10px] uppercase tracking-[0.14em] text-dim transition hover:border-lime/40 hover:bg-surface/60 hover:text-lime md:min-h-[290px]"
              >
                <span className="flex size-10 items-center justify-center border border-line bg-ink-950/60 transition group-hover:border-lime/40">
                  <Plus className="size-4" />
                </span>
                add another station
              </button>
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <div className="border border-line bg-surface/70">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-fog">
                Live feed
              </h2>
              <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-lime">
                <span className="size-1.5 animate-blink bg-lime" /> realtime
              </span>
            </div>
            <div className="px-4">
              {isLoading ? (
                <div className="space-y-3 py-4">
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                </div>
              ) : data?.recentActivities.length ? (
                <ul>
                  {data.recentActivities.slice(0, 8).map((item) => (
                    <ActivityRow key={item.id} item={item} />
                  ))}
                </ul>
              ) : (
                <div className="py-8 text-center">
                  <Activity className="mx-auto size-5 text-dim" />
                  <p className="mt-3 font-mono text-[10px] leading-5 text-dim">
                    Activity shows up when an agent connects and opens its first
                    task.
                  </p>
                </div>
              )}
            </div>
            {data?.recentActivities.length ? (
              <Link
                href="/dashboard"
                className="flex items-center justify-between border-t border-line px-4 py-2.5 font-mono text-[9px] uppercase tracking-[0.12em] text-dim hover:text-fog"
              >
                refresh feed <RefreshCw className="size-3" />
              </Link>
            ) : null}
          </div>

          <div className="relative overflow-hidden border border-lime/25 bg-lime/[0.04] p-4">
            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-lime">
              <Sparkles className="size-3.5" /> universal bridge
            </div>
            <p className="mt-3 font-mono text-[10px] leading-5 text-muted">
              Claude Code, Codex, OpenCode and any MCP client share the same
              project-scoped tools. One bootstrap prompt is enough.
            </p>
            <Link
              href="/agent-monitor-skill.md"
              className="mt-4 inline-flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-lime hover:underline"
            >
              read the skill manifest <ArrowRight className="size-3" />
            </Link>
          </div>
        </aside>
      </div>

      <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
