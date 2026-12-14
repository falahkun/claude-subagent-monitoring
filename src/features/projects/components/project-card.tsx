import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Bot, ListTodo } from "lucide-react";
import { cn } from "@/utils/cn";
import { pct } from "@/utils/format";
import type { ProjectSummary } from "@/features/projects/types";

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const completion = pct(project.doneCount, project.taskCount);
  const online = project.onlineAgentCount > 0;

  return (
    <Link
      href={`/projects/${project.id}`}
      className="group relative flex flex-col border border-line bg-surface/80 transition hover:-translate-y-0.5 hover:border-line-bright hover:bg-surface-2/80 hover:shadow-pixel-sm"
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.16em] text-dim">
          <span
            className={cn(
              "size-1.5",
              online ? "animate-blink bg-lime" : "bg-dim",
            )}
          />
          {online ? `${project.onlineAgentCount} on shift` : "quiet floor"}
        </span>
        <ArrowUpRight className="size-3.5 text-dim transition group-hover:text-lime" />
      </div>

      <div className="relative h-[118px] overflow-hidden border-b border-line bg-[#0d1318]">
        <div className="room-wall absolute inset-0 opacity-90" />
        <div className="absolute inset-x-0 bottom-0 h-[66px] border-t-2 border-ink-950 bg-[#1a222b]">
          <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(0,0,0,.18)_25%,transparent_25%,transparent_75%,rgba(0,0,0,.18)_75%)] bg-[length:22px_22px]" />
        </div>
        <div className="absolute bottom-2 left-1/2 flex w-full -translate-x-1/2 items-end justify-center gap-1">
          {[0, 1, 2].map((index) => {
            const active = index < Math.max(project.onlineAgentCount, 1);
            const sprite =
              online && index < project.onlineAgentCount
                ? `working-${(index % 4) + 1}`
                : "sleep-0";
            return (
              <div
                key={index}
                className={cn(
                  "relative flex h-[70px] w-[70px] items-end justify-center",
                  !active && "opacity-40",
                )}
              >
                <Image
                  src={`/sprites/cat/${sprite}.png`}
                  alt=""
                  width={187}
                  height={196}
                  unoptimized
                  className={cn(
                    "image-pixel",
                    sprite.startsWith("working")
                      ? "w-[70px]"
                      : "w-[46px] translate-y-3",
                  )}
                />
              </div>
            );
          })}
        </div>
        {!online && (
          <span className="absolute left-3 top-3 border border-line bg-ink-950/80 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
            waiting for an agent
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="truncate text-[15px] font-bold tracking-[-0.02em] text-fog group-hover:text-lime">
          {project.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 min-h-[32px] font-mono text-[10px] leading-4 text-muted">
          {project.description || "No description yet."}
        </p>

        <div className="mt-4 flex items-center gap-4 font-mono text-[9px] text-dim">
          <span className="flex items-center gap-1.5">
            <Bot className="size-3 text-muted" /> {project.agentCount} agents
          </span>
          <span className="flex items-center gap-1.5">
            <ListTodo className="size-3 text-muted" /> {project.openTaskCount}{" "}
            open
          </span>
          <span className="ml-auto text-muted">{completion}%</span>
        </div>
        <div className="mt-2 h-1.5 w-full border border-line bg-ink-950">
          <div
            className="h-full bg-lime"
            style={{ width: `${completion}%` }}
          />
        </div>
      </div>
    </Link>
  );
}
