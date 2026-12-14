"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Expand,
  Maximize2,
  Minus,
  Plus,
  Radio,
  UserX,
  Users,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { Badge } from "@/components/ui/badge";
import { skinSwatch } from "@/features/agents/utils/cat-skins";
import type { BoardAgent, BoardData } from "@/features/projects/types";
import {
  DESKS,
  FLOOR_TOP,
  SCENE,
} from "@/features/workspace/utils/office-layout";
import { PixelAgent } from "@/features/workspace/components/pixel-agent";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.75;

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

function Desk({ index, empty }: { index: number; empty: boolean }) {
  const desk = DESKS[index];
  if (!desk) return null;
  return (
    <div
      className="absolute"
      style={{
        left: desk.x,
        top: desk.floor,
        transform: "translate(-50%, -100%)",
        zIndex: Math.round(desk.floor / 10) + 8,
      }}
      aria-hidden
    >
      {empty ? (
        <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap border border-line bg-ink-950/80 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.12em] text-dim">
          desk {index + 1}
        </span>
      ) : null}
      <div className="relative h-[64px] w-[124px]">
        <div className="absolute bottom-[24px] left-1/2 h-[36px] w-[50px] -translate-x-1/2 border-2 border-ink-950 bg-[#0a0f16] p-[3px] shadow-[2px_2px_0_rgba(0,0,0,0.5)]">
          <div className="crt-panel h-full w-full overflow-hidden p-1">
            <div className="h-[2px] w-3/4 bg-lime/70" />
            <div className="mt-[3px] h-[2px] w-1/2 bg-cyan/50" />
            <div className="mt-[3px] h-[2px] w-2/3 bg-lime/40" />
            <div className="mt-[3px] h-[2px] w-1/3 bg-fog/25" />
          </div>
        </div>
        <div className="absolute bottom-[21px] left-1/2 h-[5px] w-[16px] -translate-x-1/2 bg-[#2a3442]" />
        <div className="absolute bottom-[21px] left-[16px] h-[5px] w-[8px] bg-[#2a3442]" />
        <div className="desk absolute bottom-0 left-0 h-[20px] w-full border-2 border-ink-950" />
        <div className="absolute -right-1 bottom-[18px] h-[10px] w-[8px] border-2 border-ink-950 bg-[#3a4658]">
          <div className="mx-auto h-[3px] w-[2px] bg-ink-950" />
        </div>
        <div className="absolute bottom-[-6px] left-1/2 h-[22px] w-[26px] -translate-x-1/2">
          <div className="absolute inset-x-0 top-0 h-[9px] border-2 border-ink-950 bg-[#2b3543]" />
          <div className="absolute bottom-0 left-1/2 h-[14px] w-[5px] -translate-x-1/2 bg-[#202936]" />
        </div>
      </div>
    </div>
  );
}

function RoomDetails({ agents }: { agents: BoardAgent[] }) {
  const online = agents.filter((agent) => agent.online).length;
  return (
    <>
      {/* wallpaper / wall */}
      <div
        className="room-wall absolute inset-x-0 top-0 overflow-hidden"
        style={{ height: FLOOR_TOP + 2 }}
      >
        {/* ceiling strip */}
        <div className="absolute inset-x-0 top-0 h-7 border-b-2 border-ink-950 bg-[#0d1117]">
          <div className="flex h-full items-center justify-between px-4">
            <span className="font-pixel text-[7px] tracking-[0.1em] text-dim">
              AGENT STATION · FLOOR 01
            </span>
            <span className="flex items-center gap-1.5 font-mono text-[7px] uppercase tracking-[0.14em] text-lime">
              <span className="size-1 animate-blink bg-lime" /> live
            </span>
          </div>
        </div>
        {/* ceiling lamps */}
        {[180, 490, 800].map((left) => (
          <div
            key={left}
            className="absolute top-7 h-5 w-24 -translate-x-1/2"
            style={{ left }}
          >
            <div className="mx-auto h-3 w-1 bg-[#2a3442]" />
            <div className="h-2 w-full border border-ink-950 bg-[#3a4658]" />
            <div className="mx-auto h-4 w-16 bg-[radial-gradient(ellipse_at_top,rgba(201,244,92,0.16),transparent_70%)]" />
          </div>
        ))}

        {/* window */}
        <div className="absolute left-8 top-[52px] h-[146px] w-[244px] border-4 border-ink-950 bg-[#08131d] p-1.5 shadow-[4px_4px_0_rgba(0,0,0,0.35)]">
          <div className="relative h-full w-full overflow-hidden bg-[#0b1b29]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_18%,rgba(112,230,238,0.28),transparent_44%),linear-gradient(180deg,#0d2233,#08131d)]" />
            <div className="absolute right-6 top-5 size-4 bg-[#e7f7c9] shadow-[0_0_18px_rgba(231,247,201,0.65)]" />
            <div className="absolute bottom-0 left-0 right-0 h-12">
              <div className="absolute bottom-0 left-2 h-7 w-4 bg-[#0a141d]" />
              <div className="absolute bottom-0 left-8 h-11 w-5 bg-[#0c1924]" />
              <div className="absolute bottom-0 left-[62px] h-8 w-4 bg-[#0a141d]" />
              <div className="absolute bottom-0 right-3 h-14 w-5 bg-[#0c1924]" />
              <div className="absolute bottom-0 right-10 h-9 w-4 bg-[#0a141d]" />
              <div className="absolute bottom-0 right-[64px] h-6 w-3 bg-[#0c1924]" />
            </div>
            <div className="absolute left-3 top-4 font-pixel text-[6px] leading-relaxed text-cyan/70">
              DOWNTOWN
              <br />
              NIGHT SHIFT
            </div>
            <div className="absolute inset-y-0 left-1/2 w-[3px] bg-ink-950/85" />
            <div className="absolute inset-x-0 top-1/2 h-[3px] bg-ink-950/85" />
          </div>
        </div>

        {/* whiteboard */}
        <div className="absolute left-[320px] top-[52px] h-[126px] w-[240px] border-4 border-[#39424e] bg-[#dfe6ea] p-2 shadow-[4px_4px_0_rgba(0,0,0,0.35)]">
          <div className="flex items-start justify-between">
            <span className="font-pixel text-[7px] text-[#2b3340]">SPRINT 07</span>
            <span className="font-mono text-[7px] font-bold text-[#c0563f]">
              SHIP IT
            </span>
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="h-[3px] w-4/5 bg-[#8e98a2]" />
            <div className="h-[3px] w-3/5 bg-[#8e98a2]" />
            <div className="h-[3px] w-2/3 bg-[#8e98a2]" />
          </div>
          <div className="absolute bottom-2 left-2 flex gap-1">
            {["#ffc46b", "#c9f45c", "#70e6ee"].map((color) => (
              <span
                key={color}
                className="h-3 w-4 border border-black/10"
                style={{ background: color }}
              />
            ))}
          </div>
          <div className="absolute -bottom-2 left-1/2 h-2 w-8 -translate-x-1/2 bg-[#5d6a7a]" />
        </div>

        {/* clock */}
        <div className="absolute left-[624px] top-[56px] flex size-14 items-center justify-center rounded-full border-4 border-ink-950 bg-[#e6ecf2] shadow-[3px_3px_0_rgba(0,0,0,0.3)]">
          <span className="absolute h-4 w-[2px] translate-y-[-7px] bg-[#2b3340]" />
          <span className="absolute h-[2px] w-3 translate-x-[5px] bg-[#2b3340]" />
          <span className="size-1 bg-[#2b3340]" />
        </div>

        {/* poster */}
        <div className="absolute left-[740px] top-[54px] w-[96px] rotate-1 border-4 border-ink-950 bg-[#1d2a21] p-2 text-center shadow-[3px_3px_0_rgba(0,0,0,0.3)]">
          <span className="font-pixel text-[8px] leading-relaxed text-lime">
            WORK
            <br />
            IN
            <br />
            PUBLIC
          </span>
        </div>

        {/* shelf */}
        <div className="absolute left-[600px] top-[180px] h-[44px] w-[104px] border-2 border-ink-950 bg-[#2a3442]">
          <div className="absolute inset-x-1 top-3 flex gap-1">
            {["#ff7f6e", "#ffc46b", "#c9f45c", "#70e6ee", "#b9a2ff"].map(
              (color) => (
                <span
                  key={color}
                  className="h-5 w-2 border border-black/20"
                  style={{ background: color }}
                />
              ),
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#1b222c]" />
        </div>

        {/* wall notes */}
        <div className="absolute left-[360px] top-[196px] flex gap-2">
          {["#ffc46b", "#70e6ee", "#c9f45c"].map((color, index) => (
            <span
              key={color}
              className={cn(
                "block h-8 w-8 border border-black/20 p-1 font-mono text-[6px] text-[#2b3340]",
                index % 2 === 0 ? "rotate-2" : "-rotate-2",
              )}
              style={{ background: color }}
            >
              {index === 0 ? "api" : index === 1 ? "tests" : "ship"}
            </span>
          ))}
        </div>
      </div>

      {/* floor */}
      <div
        className="room-floor absolute inset-x-0 bottom-0 border-t-4 border-ink-950"
        style={{ top: FLOOR_TOP }}
      >
        <div className="absolute inset-x-0 top-0 h-4 bg-[linear-gradient(180deg,rgba(0,0,0,0.35),transparent)]" />

        {/* center rug between row 1 & row 2 */}
        <div className="absolute left-[402px] top-[196px] h-[94px] w-[176px] border-4 border-[#273342] bg-[#23303a]">
          <div className="absolute inset-2 border border-lime/15" />
          <div className="absolute inset-4 border border-dashed border-lime/10" />
        </div>

        {/* couch (lounge corner) */}
        <div className="absolute left-[800px] top-[16px] h-[54px] w-[116px]" aria-hidden>
          <div className="absolute inset-x-0 top-2 h-[34px] border-2 border-ink-950 bg-[#324a3c]">
            <div className="absolute inset-x-1 top-1 h-[24px] border border-[#476853]" />
            <div className="absolute inset-y-0 left-[31%] w-[2px] bg-[#24362c]" />
            <div className="absolute inset-y-0 left-[63%] w-[2px] bg-[#24362c]" />
          </div>
          <div className="absolute -left-1 top-1 h-[38px] w-3 border-2 border-ink-950 bg-[#3c5a49]" />
          <div className="absolute -right-1 top-1 h-[38px] w-3 border-2 border-ink-950 bg-[#3c5a49]" />
          <div className="absolute bottom-0 left-1 h-2 w-2 bg-ink-950" />
          <div className="absolute bottom-0 right-1 h-2 w-2 bg-ink-950" />
        </div>

        {/* coffee table */}
        <div className="absolute left-[716px] top-[34px] h-[34px] w-[70px]" aria-hidden>
          <div className="absolute inset-x-0 top-1 h-3 border-2 border-ink-950 bg-[#7a5130]" />
          <div className="absolute left-2 top-0 h-3 w-2.5 border border-ink-950 bg-[#e6ecf2]">
            <div className="absolute -right-1 top-0 h-1.5 w-1 rounded-r bg-[#e6ecf2]" />
          </div>
          <div className="absolute left-8 top-0 h-2.5 w-3 border border-ink-950 bg-[#70e6ee]" />
          <div className="absolute bottom-0 left-3 h-[18px] w-1 bg-[#3d2817]" />
          <div className="absolute bottom-0 right-3 h-[18px] w-1 bg-[#3d2817]" />
          <div className="absolute -top-4 right-1 font-mono text-[6px] uppercase tracking-[0.1em] text-amber/70">
            coffee
          </div>
        </div>

        {/* plant */}
        <div className="absolute left-[924px] top-[200px]" aria-hidden>
          <div className="relative h-[74px] w-[38px]">
            <span className="absolute left-1/2 top-0 h-8 w-2 -translate-x-1/2 rounded bg-[#3f5a40]" />
            <span className="absolute left-0 top-4 h-2 w-6 -rotate-45 rounded bg-[#4b6b4c]" />
            <span className="absolute right-0 top-4 h-2 w-6 rotate-45 rounded bg-[#4b6b4c]" />
            <span className="absolute left-2 top-8 h-2 w-7 -rotate-12 rounded bg-[#527553]" />
            <span className="absolute right-2 top-9 h-2 w-7 rotate-12 rounded bg-[#527553]" />
            <div className="absolute bottom-0 left-1/2 h-[30px] w-[30px] -translate-x-1/2 border-2 border-ink-950 bg-[#8b572f]">
              <div className="mx-auto mt-1 h-[3px] w-[20px] bg-[#5a3721]" />
            </div>
          </div>
        </div>

        {/* doorway */}
        <div className="absolute left-0 top-[148px] h-[120px] w-[68px] border-y-4 border-r-4 border-ink-950 bg-[#0a0d11]">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(201,244,92,0.05),transparent)]" />
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 font-pixel text-[6px] text-dim">
            IN
          </span>
        </div>

        <div className="absolute left-[18px] top-[14px] border border-line bg-ink-950/80 px-2 py-1 font-mono text-[7px] uppercase tracking-[0.14em] text-dim">
          floor · {online} on shift
        </div>

        <div className="absolute bottom-[14px] right-[18px] flex items-center gap-2">
          {[
            ["working", "bg-lime"],
            ["idle", "bg-amber"],
            ["offline", "bg-dim"],
          ].map(([label, dot]) => (
            <span
              key={label}
              className="flex items-center gap-1 border border-line bg-ink-950/80 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-muted"
            >
              <span className={cn("size-1", dot)} /> {label}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

export function OfficeStage({
  board,
  selectedAgentId,
  onSelectAgent,
  onOpenSetup,
  onFireAgent,
  firingAgentId,
}: {
  board: BoardData;
  selectedAgentId: string | null;
  onSelectAgent: (agentId: string) => void;
  onOpenSetup: () => void;
  onFireAgent?: (agentId: string) => void;
  firingAgentId?: string | null;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 980, height: 640 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const [confirmFireId, setConfirmFireId] = useState<string | null>(null);

  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    moved: false,
  });

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const update = () => {
      const { clientWidth, clientHeight } = element;
      if (clientWidth > 0 && clientHeight > 0) {
        setViewportSize({ width: clientWidth, height: clientHeight });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fitScale = Math.min(
    (viewportSize.width - 24) / SCENE.width,
    (viewportSize.height - 24) / SCENE.height,
  );
  const effectiveScale = Math.max(0.25, fitScale) * zoom;

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const zoomAt = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number) => {
      const nextZoom = clampZoom(nextZoomRaw);
      const element = viewportRef.current;
      if (!element || clientX === undefined || clientY === undefined) {
        setZoom(nextZoom);
        return;
      }
      const rect = element.getBoundingClientRect();
      const pointerX = clientX - rect.left - rect.width / 2;
      const pointerY = clientY - rect.top - rect.height / 2;
      const ratio = nextZoom / zoom;
      setPan((prev) => ({
        x: pointerX - (pointerX - prev.x) * ratio,
        y: pointerY - (pointerY - prev.y) * ratio,
      }));
      setZoom(nextZoom);
    },
    [zoom],
  );

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.12 : 0.89;
      zoomAt(zoom * factor, event.clientX, event.clientY);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoom, zoomAt]);

  const agents = board.agents;
  const workingDesks = new Set(
    agents
      .filter((agent) => agent.online && agent.effectiveStatus === "working")
      .map((agent) => agent.deskIndex),
  );
  const online = agents.filter((agent) => agent.online).length;
  const selected = agents.find((agent) => agent.id === selectedAgentId) ?? null;

  return (
    <div className="relative border border-line bg-[#070a0e] shadow-pixel-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-ink-950/80 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="font-pixel text-[8px] tracking-[0.08em] text-muted">
            {board.project.name.toUpperCase()}
          </span>
          <Badge tone="lime">
            <Radio className="size-2.5" /> floor live
          </Badge>
        </div>

        <div className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.12em] text-dim">
          <span className="hidden items-center gap-1.5 sm:flex">
            <Users className="size-3" />
            {online}/{Math.max(agents.length, 2)} on shift
          </span>

          <div className="flex items-center border border-line bg-surface-2">
            <button
              type="button"
              onClick={() => zoomAt(zoom / 1.2)}
              className="p-1 text-muted transition hover:text-lime"
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Minus className="size-3" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="border-x border-line px-2 py-0.5 font-mono text-[8px] text-fog transition hover:text-lime"
              title="Reset zoom & pan"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => zoomAt(zoom * 1.2)}
              className="p-1 text-muted transition hover:text-lime"
              aria-label="Zoom in"
              title="Zoom in"
            >
              <Plus className="size-3" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="border-l border-line p-1 text-muted transition hover:text-lime"
              aria-label="Fit canvas"
              title="Fit to screen"
            >
              <Maximize2 className="size-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenSetup}
            className="border border-line bg-surface-2 p-1 text-muted transition hover:border-lime/40 hover:text-lime"
            aria-label="Open connection setup"
            title="Connect an agent"
          >
            <Expand className="size-3" />
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          panStateRef.current = {
            active: true,
            startX: event.clientX,
            startY: event.clientY,
            origPanX: pan.x,
            origPanY: pan.y,
            moved: false,
          };
          setPanning(true);
        }}
        onPointerMove={(event) => {
          const state = panStateRef.current;
          if (!state.active) return;
          const dx = event.clientX - state.startX;
          const dy = event.clientY - state.startY;
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            state.moved = true;
          }
          setPan({ x: state.origPanX + dx, y: state.origPanY + dy });
        }}
        onPointerUp={() => {
          panStateRef.current.active = false;
          setPanning(false);
        }}
        onPointerCancel={() => {
          panStateRef.current.active = false;
          setPanning(false);
        }}
        onClickCapture={(event) => {
          if (panStateRef.current.moved) {
            event.stopPropagation();
            panStateRef.current.moved = false;
          }
        }}
        className={cn(
          "scanlines vignette relative h-[calc(100vh-215px)] min-h-[520px] w-full select-none overflow-hidden touch-none",
          "bg-[radial-gradient(circle_at_center,#101722_0%,#06090e_100%)]",
          panning ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        {/* subtle canvas grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(rgba(201,244,92,0.35) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* transformed 980x700 office scene centered in canvas */}
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: SCENE.width,
            height: SCENE.height,
            transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${effectiveScale})`,
            transformOrigin: "center center",
          }}
        >
          <div className="relative h-full w-full overflow-hidden border-2 border-line bg-[#070a0e] shadow-[0_18px_50px_rgba(0,0,0,0.65)]">
            <RoomDetails agents={agents} />

            {DESKS.map((desk) => (
              <Desk
                key={desk.index}
                index={desk.index}
                empty={!workingDesks.has(desk.index)}
              />
            ))}

            {agents.map((agent) => (
              <PixelAgent
                key={agent.id}
                agent={agent}
                selected={agent.id === selectedAgentId}
                onSelect={onSelectAgent}
              />
            ))}

            {agents.length === 0 && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink-950/35">
                <div className="max-w-[300px] border border-lime/30 bg-ink-950/95 p-4 text-center shadow-[4px_4px_0_#000]">
                  <span className="font-pixel text-[8px] text-lime">
                    EMPTY FLOOR
                  </span>
                  <p className="mt-3 font-mono text-[9px] leading-5 text-muted">
                    No agent has clocked in yet. Connect Claude Code, Codex or
                    OpenCode with this station&apos;s key.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenSetup}
                    className="mt-3 border border-lime bg-lime px-3 py-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-ink-950"
                  >
                    show setup prompt
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* floating stats HUD */}
        <div className="pointer-events-none absolute left-3 top-3 z-30 flex flex-wrap gap-2">
          {[
            {
              label: "Active now",
              value: board.stats.inProgress,
              detail: "in progress + blocked",
              color: "text-cyan",
            },
            {
              label: "Awaiting review",
              value: board.stats.review,
              detail: "ready for a human",
              color: "text-amber",
            },
            {
              label: "Completion",
              value: `${board.stats.completionRate}%`,
              detail: `${board.stats.stepsDone}/${board.stats.totalSteps} steps`,
              color: "text-lime",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 border border-line/85 bg-ink-950/85 px-2.5 py-1.5 shadow-[2px_2px_0_#000] backdrop-blur-sm"
            >
              <div>
                <p className="font-mono text-[7px] uppercase tracking-[0.14em] text-dim">
                  {item.label}
                </p>
                <p className="hidden font-mono text-[7px] text-dim sm:block">
                  {item.detail}
                </p>
              </div>
              <p
                className={cn(
                  "text-base font-bold leading-none tracking-[-0.04em]",
                  item.color,
                )}
              >
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* canvas hint */}
        <div className="pointer-events-none absolute right-3 top-3 z-30 hidden border border-line/70 bg-ink-950/80 px-2 py-1 font-mono text-[7px] uppercase tracking-[0.12em] text-dim lg:block">
          scroll to zoom · drag to pan
        </div>

        {selected && (
          <div className="absolute bottom-3 left-3 z-40 w-[248px] border border-line bg-ink-950/95 p-3 shadow-[3px_3px_0_#000]">
            <div className="flex items-center gap-2">
              <span
                className="size-2.5 border border-black/40"
                style={{ background: skinSwatch(selected.skin) }}
              />
              <span className="truncate font-mono text-[10px] font-bold text-fog">
                {selected.name}
              </span>
              <span className="ml-auto font-mono text-[7px] uppercase tracking-[0.12em] text-dim">
                desk {selected.deskIndex + 1}
              </span>
            </div>
            <p className="mt-2 truncate font-mono text-[8px] text-muted">
              {selected.provider} · {selected.effectiveStatus}
            </p>
            <p className="mt-1 line-clamp-2 min-h-[22px] font-mono text-[8px] leading-4 text-cyan">
              {selected.currentTaskTitle ?? "No task claimed right now."}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2">
              <Link
                href={`/projects/${board.project.id}?tab=overview`}
                className="font-mono text-[7px] uppercase tracking-[0.12em] text-dim hover:text-lime"
              >
                open roster →
              </Link>
              {board.isOwner && onFireAgent && (
                confirmFireId === selected.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={firingAgentId === selected.id}
                      onClick={() => {
                        onFireAgent(selected.id);
                        setConfirmFireId(null);
                      }}
                      className="border border-coral/70 bg-coral/15 px-1.5 py-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.1em] text-coral transition hover:bg-coral hover:text-ink-950 disabled:opacity-50"
                    >
                      {firingAgentId === selected.id ? "firing…" : "confirm"}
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
                    onClick={() => setConfirmFireId(selected.id)}
                    className="inline-flex items-center gap-1 border border-line px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-muted transition hover:border-coral/50 hover:text-coral"
                    title="Fire this agent and free its desk"
                  >
                    <UserX className="size-2.5" /> fire
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
