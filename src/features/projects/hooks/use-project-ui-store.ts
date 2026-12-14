"use client";

import { create } from "zustand";

export type ProjectTab = "office" | "overview" | "setup";
export type RealtimeStatus = "connecting" | "live" | "offline";

const WIDTH_STORAGE_KEY = "agent-station:kanban-width-vw";
export const DEFAULT_BOARD_WIDTH_VW = 50;
export const MIN_BOARD_WIDTH_VW = 28;
export const MAX_BOARD_WIDTH_VW = 85;

export function clampBoardWidthVw(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BOARD_WIDTH_VW;
  return Math.min(MAX_BOARD_WIDTH_VW, Math.max(MIN_BOARD_WIDTH_VW, value));
}

type ProjectUiState = {
  tab: ProjectTab;
  selectedAgentId: string | null;
  selectedTaskId: string | null;
  boardExpanded: boolean;
  boardWidthVw: number;
  taskDialogOpen: boolean;
  setupDialogOpen: boolean;
  realtimeStatus: RealtimeStatus;
  lastEventAt: number | null;
  setTab: (tab: ProjectTab) => void;
  openSetup: () => void;
  closeSetup: () => void;
  selectAgent: (agentId: string | null) => void;
  selectTask: (taskId: string | null) => void;
  toggleBoard: () => void;
  setBoardExpanded: (open: boolean) => void;
  setBoardWidthVw: (vw: number) => void;
  hydrateBoardWidth: () => void;
  setTaskDialogOpen: (open: boolean) => void;
  setRealtimeStatus: (status: RealtimeStatus) => void;
  markEvent: () => void;
  reset: () => void;
};

const initialState = {
  tab: "office" as ProjectTab,
  selectedAgentId: null,
  selectedTaskId: null,
  boardExpanded: false,
  boardWidthVw: DEFAULT_BOARD_WIDTH_VW,
  taskDialogOpen: false,
  setupDialogOpen: false,
  realtimeStatus: "connecting" as RealtimeStatus,
  lastEventAt: null,
};

export const useProjectUiStore = create<ProjectUiState>((set) => ({
  ...initialState,
  setTab: (tab) => set({ tab }),
  openSetup: () => set({ tab: "setup", setupDialogOpen: true }),
  closeSetup: () => set({ setupDialogOpen: false }),
  selectAgent: (selectedAgentId) => set({ selectedAgentId }),
  selectTask: (selectedTaskId) => set({ selectedTaskId }),
  toggleBoard: () => set((state) => ({ boardExpanded: !state.boardExpanded })),
  setBoardExpanded: (boardExpanded) => set({ boardExpanded }),
  setBoardWidthVw: (vw) => {
    const clamped = clampBoardWidthVw(Math.round(vw * 10) / 10);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(WIDTH_STORAGE_KEY, String(clamped));
      } catch {
        // ignore storage quota / privacy mode errors
      }
    }
    set({ boardWidthVw: clamped });
  },
  hydrateBoardWidth: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(WIDTH_STORAGE_KEY);
      if (!raw) return;
      const parsed = Number.parseFloat(raw);
      if (Number.isFinite(parsed)) {
        set({ boardWidthVw: clampBoardWidthVw(parsed) });
      }
    } catch {
      // ignore storage errors
    }
  },
  setTaskDialogOpen: (taskDialogOpen) => set({ taskDialogOpen }),
  setRealtimeStatus: (realtimeStatus) => set({ realtimeStatus }),
  markEvent: () => set({ lastEventAt: Date.now() }),
  reset: () =>
    set((state) => ({
      ...initialState,
      boardWidthVw: state.boardWidthVw,
    })),
}));
