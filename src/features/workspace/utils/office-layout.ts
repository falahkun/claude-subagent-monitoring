import { MAX_AGENTS } from "@/features/agents/constants";

export const SCENE = { width: 980, height: 700 } as const;

export const FLOOR_TOP = 310;

export type DeskSlot = {
  index: number;
  x: number;
  floor: number;
};

export const DESK_COLUMNS = 5;
export const DESK_ROW_FLOORS = [472, 648] as const;

export const DESKS: DeskSlot[] = Array.from(
  { length: MAX_AGENTS },
  (_, index) => {
    const col = index % DESK_COLUMNS;
    const row = Math.floor(index / DESK_COLUMNS);
    return {
      index,
      x: 150 + col * 170,
      floor: DESK_ROW_FLOORS[row] ?? DESK_ROW_FLOORS[1],
    };
  },
);

export type OfficeSpot = {
  id: string;
  x: number;
  y: number;
  label: string;
};

export const SPOTS: OfficeSpot[] = [
  { id: "door", x: 42, y: 540, label: "door" },
  { id: "window", x: 160, y: 390, label: "window" },
  { id: "rug", x: 490, y: 560, label: "rug" },
  { id: "coffee", x: 780, y: 376, label: "coffee" },
  { id: "plant", x: 936, y: 560, label: "plant" },
  { id: "couch", x: 860, y: 368, label: "couch" },
  { id: "shelf", x: 640, y: 376, label: "shelf" },
];

export const BREAK_SPOT: OfficeSpot = {
  id: "break",
  x: 780,
  y: 376,
  label: "break table",
};

export const SLEEP_SPOT: OfficeSpot = {
  id: "sleep",
  x: 490,
  y: 560,
  label: "rug",
};

export const IDLE_SPOT: OfficeSpot = {
  id: "idle",
  x: 490,
  y: 560,
  label: "floor",
};

export const DOOR_SPOT: OfficeSpot = {
  id: "door",
  x: 42,
  y: 540,
  label: "door",
};

export function deskFor(index: number): DeskSlot {
  return DESKS[index % DESKS.length];
}

export function randomWalkSpot(): OfficeSpot {
  const options = SPOTS.filter((spot) => spot.id !== "door");
  return options[Math.floor(Math.random() * options.length)];
}

export function scenePercent(value: number, total: number): string {
  return `${(value / total) * 100}%`;
}
