"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock3,
  ExternalLink,
  KeyRound,
  ListChecks,
  Radio,
  Sparkles,
  UserX,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { formatDate, pct, relativeTime } from "@/utils/format";
import { Badge } from "@/components/ui/badge";
import { skinSwatch } from "@/features/agents/utils/cat-skins";
import type { BoardData } from "@/features/projects/types";

function statTone(status: string) {
  if (status === "working") return "text-lime";
  if (status === "idle") return "text-amber";
  return "text-dim";
}

export function ProjectOverview({
  board,
  onFireAgent,
  firingAgentId,
}: {
  board: BoardData;
  onFireAgent?: (agentId: string) => void;
  firingAgentId?: string | null;
}) {
  const [confirmFireId, setConfirmFireId] = useState<string | null>(null);
  const { stats, agents, activities, project, connection } = board;
  const completion = pct(stats.done, Math.max(stats.totalTasks, 1));

  const pipeline = [
    { label: "Backlog", value: stats.backlog, color: "bg-muted" },
    { label: "In progress", value: stats.inProgress, color: "bg-cyan" },
    { label: "Review", value: stats.review, color: "bg-amber" },
    { label: "Done", value: stats.done, color: "bg-lime" },
  ];

  return (
    <div className="grid gap-4 p-1 xl:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Tasks",
              value: stats.totalTasks,
              detail: `${stats.done} completed`,
              icon: <ListChecks className="size-4 text-violet" />,
            },
            {
              label: "Completion",
              value: `${completion}%`,
              detail: `${stats.stepsDone}/${stats.totalSteps} steps closed`,
              icon: <CheckCircle2 className="size-4 text-lime" />,
            },
            {
              label: "On shift",
              value: `${stats.onlineAgents}/${stats.totalAgents}`,
              detail: "heartbeat under 2 min",
              icon: <Bot className="size-4 text-cyan" />,
            },
            {
              label: "Open",
              value: stats.totalTasks - stats.done,
              detail: "waiting for a session",
              icon: <Clock3 className="size-4 text-amber" />,
            },
          ].map((card) => (
            <div
              key={card.label}
              className="border border-line bg-surface/70 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-dim">
                  {card.label}
                </span>
                {card.icon}
              </div>
              <p className="mt-2 text-2xl font-bold leading-none tracking-[-0.04em] text-fog">
                {card.value}
              </p>
              <p className="mt-1.5 font-mono text-[8px] text-dim">
                {card.detail}
              </p>
            </div>
          ))}
        </div>

        <section className="border border-line bg-surface/70">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <h2 className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-fog">
              Pipeline
            </h2>
            <Badge tone="lime">{completion}% shipped</Badge>
          </div>
          <div className="space-y-2.5 p-4">
            {pipeline.map((stage) => (
              <div key={stage.label} className="flex items-center gap-3">
                <span className="w-20 font-mono text-[8px] uppercase tracking-[0.1em] text-dim">
                  {stage.label}
                </span>
                <div className="flex h-2 flex-1 border border-line bg-ink-950">
                  <div
                    className={cn("h-full transition-[width]", stage.color)}
                    style={{
                      width: `${
                        stats.totalTasks
                          ? (stage.value / stats.totalTasks) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <span className="w-6 text-right font-mono text-[9px] text-muted">
                  {stage.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-line bg-surface/70">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <h2 className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-fog">
              <Bot className="size-3 text-cyan" /> Roster
            </h2>
            <span className="font-mono text-[8px] text-dim">
              {agents.length} registered
            </span>
          </div>
          {agents.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
              <Image
                src="/sprites/cat/sleep-0.png"
                alt=""
                width={179}
                height={140}
                unoptimized
                className="image-pixel w-24 opacity-60"
              />
              <p className="max-w-sm font-mono text-[9px] leading-5 text-dim">
                No agent has joined this station yet. Open the setup tab and
                paste the bootstrap prompt into your coding session.
              </p>
            </div>
          ) : (
            <div className="grid gap-2 p-3 sm:grid-cols-2">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-start gap-2.5 border border-line bg-ink-950/40 p-2.5"
                >
                  <span
                    className="mt-0.5 flex size-7 shrink-0 items-center justify-center border border-black/40"
                    style={{ background: skinSwatch(agent.skin) }}
                  >
                    <span className="font-pixel text-[6px] text-ink-950">
                      {agent.deskIndex + 1}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-mono text-[10px] font-bold text-fog">
                      <span
                        className={cn(
                          "size-1.5 shrink-0",
                          agent.online
                            ? agent.effectiveStatus === "working"
                              ? "animate-blink bg-lime"
                              : "bg-amber"
                            : "bg-dim",
                        )}
                      />
                      {agent.name}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[7px] uppercase tracking-[0.1em] text-dim">
                      {agent.provider} · {agent.role}
                    </p>
                    <p
                      className={cn(
                        "mt-1 truncate font-mono text-[8px]",
                        statTone(agent.effectiveStatus),
                      )}
                    >
                      {agent.currentTaskTitle ??
                        (agent.online ? "waiting for work" : "offline")}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="font-mono text-[7px] uppercase tracking-[0.1em] text-dim">
                      {agent.effectiveStatus}
                    </span>
                    {board.isOwner && onFireAgent && (
                      confirmFireId === agent.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={firingAgentId === agent.id}
                            onClick={() => {
                              onFireAgent(agent.id);
                              setConfirmFireId(null);
                            }}
                            className="border border-coral/70 bg-coral/15 px-1.5 py-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.1em] text-coral transition hover:bg-coral hover:text-ink-950 disabled:opacity-50"
                          >
                            {firingAgentId === agent.id ? "firing…" : "confirm"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmFireId(null)}
                            className="border border-line px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-dim hover:text-fog"
                          >
                            no
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmFireId(agent.id)}
                          className="inline-flex items-center gap-1 border border-line px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-dim transition hover:border-coral/50 hover:text-coral"
                          title="Fire this agent and free its desk"
                        >
                          <UserX className="size-2.5" /> fire
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-4">
        <section className="border border-line bg-surface/70">
          <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
            <h2 className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-fog">
              <Activity className="size-3 text-lime" /> Activity
            </h2>
            <span className="flex items-center gap-1 font-mono text-[7px] uppercase tracking-[0.1em] text-lime">
              <span className="size-1 animate-blink bg-lime" /> live
            </span>
          </div>
          <div className="max-h-[430px] overflow-y-auto px-3">
            {activities.length === 0 ? (
              <p className="py-8 text-center font-mono text-[9px] leading-5 text-dim">
                Nothing has happened yet.
              </p>
            ) : (
              <ul>
                {activities.map((activity) => (
                  <li
                    key={activity.id}
                    className="flex gap-2 border-b border-line/70 py-2.5 last:border-0"
                  >
                    <span className="mt-1 size-1.5 shrink-0 bg-line" />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[9px] leading-4 text-muted">
                        {activity.agentName && (
                          <span className="font-bold text-fog">
                            {activity.agentName}{" "}
                          </span>
                        )}
                        {activity.message}
                      </p>
                      <p
                        className="mt-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-dim"
                        suppressHydrationWarning
                      >
                        {activity.type} · {relativeTime(activity.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="border border-line bg-surface/70">
          <div className="border-b border-line px-3 py-2.5">
            <h2 className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-fog">
              Station facts
            </h2>
          </div>
          <dl className="divide-y divide-line/70 text-[9px]">
            {[
              ["Project ID", project.id.slice(0, 8) + "…"],
              ["Created", formatDate(project.createdAt)],
              ["Owner", board.isOwner ? "you" : "another account"],
              ["API", connection ? "connected" : "read-only view"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 px-3 py-2"
              >
                <dt className="font-mono uppercase tracking-[0.12em] text-dim">
                  {label}
                </dt>
                <dd className="font-mono text-muted">{value}</dd>
              </div>
            ))}
          </dl>
          {connection && (
            <div className="border-t border-line p-3">
              <p className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
                <KeyRound className="size-3 text-lime" /> key preview
              </p>
              <p className="mt-1.5 truncate border border-line bg-ink-950 px-2 py-1.5 font-mono text-[9px] text-muted">
                {connection.secretKey.slice(0, 16)}…
              </p>
              <Link
                href="?tab=setup"
                className="mt-2 inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.12em] text-lime hover:underline"
              >
                connection setup <ExternalLink className="size-2.5" />
              </Link>
            </div>
          )}
        </section>

        <section className="relative overflow-hidden border border-lime/25 bg-lime/[0.04] p-3">
          <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-lime">
            <Sparkles className="size-3" /> tip
          </div>
          <p className="mt-2 font-mono text-[9px] leading-5 text-muted">
            Agents stream progress over WebSocket. Keep the floor open in a
            second monitor and you can watch the cat type in realtime.
          </p>
          <p className="mt-2 flex items-center gap-1 font-mono text-[8px] text-dim">
            <Radio className="size-2.5" /> path /api/socket
          </p>
        </section>
      </aside>
    </div>
  );
}
