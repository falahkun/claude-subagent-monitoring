import "server-only";
import type { Server } from "socket.io";

type GlobalWithIo = typeof globalThis & { __agentStationIo?: Server };

export type ProjectEvent =
  | "agent.connected"
  | "agent.updated"
  | "agent.disconnected"
  | "agent.fired"
  | "task.created"
  | "task.updated"
  | "task.deleted"
  | "activity.created"
  | "project.updated"
  | "board.changed";

export function emitProject(
  projectId: string,
  event: ProjectEvent,
  payload: Record<string, unknown> = {},
): void {
  const io = (globalThis as GlobalWithIo).__agentStationIo;
  if (!io) return;
  io.to(`project:${projectId}`).emit(event, {
    ...payload,
    projectId,
    at: new Date().toISOString(),
  });
}

export function emitProjectBoardChanged(
  projectId: string,
  reason: ProjectEvent,
  payload: Record<string, unknown> = {},
): void {
  emitProject(projectId, reason, payload);
  emitProject(projectId, "board.changed", { reason, ...payload });
}
