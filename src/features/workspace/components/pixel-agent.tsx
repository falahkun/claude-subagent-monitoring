"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { skinFilter } from "@/features/agents/utils/cat-skins";
import {
  frameDuration,
  spriteFrames,
  type AgentBehavior,
} from "@/features/agents/utils/cat-skins";
import type { BoardAgent } from "@/features/projects/types";
import {
  DOOR_SPOT,
  deskFor,
  randomWalkSpot,
} from "@/features/workspace/utils/office-layout";

const spriteSize: Record<AgentBehavior, { w: number; h: number }> = {
  working: { w: 187, h: 196 },
  idle: { w: 171, h: 172 },
  walking: { w: 154, h: 169 },
  eating: { w: 173, h: 153 },
  sleep: { w: 179, h: 140 },
  lovely: { w: 152, h: 165 },
  ideas: { w: 148, h: 173 },
};

const spriteWidth: Record<AgentBehavior, number> = {
  working: 128,
  idle: 94,
  walking: 86,
  eating: 94,
  sleep: 100,
  lovely: 92,
  ideas: 92,
};

const bubbleCopy: Partial<Record<AgentBehavior, string>> = {
  eating: "snack time",
  sleep: "zZ",
  lovely: "mrrp",
  ideas: "!",
};

const idleEvents: AgentBehavior[] = [
  "idle",
  "eating",
  "sleep",
  "lovely",
  "ideas",
  "walking",
];

function useSpriteFrame(behavior: AgentBehavior): string {
  const frames = spriteFrames[behavior];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
    if (frames.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % frames.length);
    }, frameDuration[behavior]);
    return () => window.clearInterval(timer);
  }, [behavior, frames]);

  return frames[index] ?? frames[0];
}

type Pose = {
  x: number;
  y: number;
  duration: number;
  facing: 1 | -1;
};

const statusTone: Record<BoardAgent["effectiveStatus"], string> = {
  working: "bg-lime",
  idle: "bg-amber",
  offline: "bg-dim",
};

export function PixelAgent({
  agent,
  selected,
  onSelect,
}: {
  agent: BoardAgent;
  selected: boolean;
  onSelect: (agentId: string) => void;
}) {
  const desk = deskFor(agent.deskIndex);
  const status = agent.effectiveStatus;
  const [activity, setActivity] = useState<AgentBehavior>(
    agent.online ? "walking" : "sleep",
  );
  const initial = useRef(true);
  const poseRef = useRef<Pose>({
    x: DOOR_SPOT.x,
    y: DOOR_SPOT.y,
    duration: 0,
    facing: 1,
  });
  const [pose, setPose] = useState<Pose>(poseRef.current);

  useEffect(() => {
    poseRef.current = pose;
  }, [pose]);

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];

    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
    };

    const place = (
      x: number,
      y: number,
      duration: number,
      facing: 1 | -1,
    ) => {
      const next: Pose = { x, y, duration, facing };
      poseRef.current = next;
      setPose(next);
    };

    const goTo = (
      x: number,
      y: number,
      next: AgentBehavior,
      ms: number,
    ) => {
      const facing: 1 | -1 = x >= poseRef.current.x ? 1 : -1;
      setActivity("walking");
      place(x, y, ms, facing);
      later(() => setActivity(next), ms + 40);
    };

    if (!agent.online) {
      setActivity("sleep");
      place(desk.x, desk.floor, 500, 1);
      return () => {
        cancelled = true;
        timers.forEach((id) => window.clearTimeout(id));
      };
    }

    const startWalkingToDesk = (delay: number, duration: number) => {
      later(() => {
        const facing: 1 | -1 = desk.x >= poseRef.current.x ? 1 : -1;
        setActivity("walking");
        place(desk.x, desk.floor, duration, facing);
        later(() => {
          setActivity(status === "working" ? "working" : "idle");
          if (status !== "working") scheduleIdle();
        }, duration + 60);
      }, delay);
    };

    let busy = false;

    function scheduleIdle() {
      later(
        () => {
          if (busy || status === "working") {
            if (status !== "working") scheduleIdle();
            return;
          }
          busy = true;
          const pick =
            idleEvents[Math.floor(Math.random() * idleEvents.length)] ??
            "idle";
          if (pick === "walking") {
            const spot = randomWalkSpot();
            goTo(spot.x, spot.y, "idle", 1300);
            later(
              () => {
                goTo(desk.x, desk.floor, "idle", 1300);
                later(() => {
                  busy = false;
                  scheduleIdle();
                }, 5200);
              },
              1300 + 3600,
            );
            return;
          }
          setActivity(pick);
          later(() => {
            setActivity("idle");
            busy = false;
            scheduleIdle();
          }, 3000 + Math.random() * 2600);
        },
        5600 + Math.random() * 9000,
      );
    }

    if (initial.current) {
      initial.current = false;
      place(DOOR_SPOT.x, DOOR_SPOT.y, 0, 1);
      setActivity("walking");
      startWalkingToDesk(220, 1500);
    } else {
      startWalkingToDesk(60, 1100);
    }

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [agent.id, agent.online, desk.floor, desk.x, status]);

  const frame = useSpriteFrame(activity);
  const size = spriteSize[activity];
  const width = spriteWidth[activity];
  const bubble = bubbleCopy[activity];
  const activityLabel =
    status === "offline"
      ? "offline"
      : status === "working"
        ? "working"
        : activity === "idle"
          ? "idle"
          : activity;

  return (
    <button
      type="button"
      onClick={() => onSelect(agent.id)}
      className={cn(
        "group absolute z-20 outline-none transition-[left,top] ease-linear focus-visible:z-40",
        activity === "sleep" && "opacity-90",
      )}
      style={{
        left: pose.x,
        top: pose.y,
        transform: "translate(-50%, -100%)",
        transitionDuration: `${pose.duration}ms`,
        zIndex: selected ? 90 : Math.round(pose.y / 10) + 10,
      }}
      aria-label={`${agent.name} — ${activityLabel}`}
      aria-pressed={selected}
    >
      <span
        className={cn(
          "absolute bottom-1 left-1/2 h-3 -translate-x-1/2 rounded-[50%] bg-black/35 blur-[2px] transition-opacity",
          activity === "sleep" && "opacity-40",
        )}
        style={{ width: width * 0.7 }}
        aria-hidden
      />

      {selected && (
        <span
          className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-[50%] border-2 border-lime/80"
          style={{ width: width * 0.82, height: 16 }}
          aria-hidden
        />
      )}

      <span
        className={cn(
          "pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 flex max-w-[160px] -translate-x-1/2 flex-col items-center gap-1",
          selected && "z-30",
        )}
      >
        {bubble && (
          <span className="animate-bob whitespace-nowrap border border-lime/40 bg-ink-950/95 px-2 py-1 font-pixel text-[7px] text-lime shadow-[2px_2px_0_#000]">
            {bubble}
          </span>
        )}
        <span
          className={cn(
            "flex items-center gap-1.5 whitespace-nowrap border bg-ink-950/95 px-2 py-1 font-mono text-[8px] shadow-[2px_2px_0_#000]",
            selected
              ? "border-lime/60 text-fog"
              : "border-line text-muted group-hover:border-line-bright group-hover:text-fog",
          )}
        >
          <span className={cn("size-1.5 shrink-0", statusTone[status])} />
          <span className="max-w-[74px] truncate font-bold">{agent.name}</span>
          <span className="text-[7px] uppercase tracking-[0.08em] text-dim">
            {activityLabel}
          </span>
        </span>
        {agent.currentTaskTitle && status === "working" && (
          <span className="max-w-[150px] truncate border border-line bg-ink-950/85 px-1.5 py-0.5 font-mono text-[7px] text-cyan">
            {agent.currentTaskTitle}
          </span>
        )}
      </span>

      <Image
        src={frame}
        alt=""
        width={size.w}
        height={size.h}
        unoptimized
        loading="eager"
        draggable={false}
        className="image-pixel pointer-events-none select-none drop-shadow-[0_5px_0_rgba(0,0,0,0.28)]"
        style={{
          width,
          height: "auto",
          filter: `${skinFilter(agent.skin)} ${
            status === "offline" ? "grayscale(0.7) brightness(0.7)" : ""
          }`.trim(),
          transform: pose.facing === -1 ? "scaleX(-1)" : undefined,
        }}
      />
    </button>
  );
}
