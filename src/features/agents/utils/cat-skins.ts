export type AgentBehavior =
  | "working"
  | "idle"
  | "eating"
  | "walking"
  | "sleep"
  | "lovely"
  | "ideas";

export type CatSkin = {
  id: string;
  label: string;
  filter: string;
  swatch: string;
};

export const catSkins: CatSkin[] = [
  { id: "mocha", label: "Mocha", filter: "none", swatch: "#b97a46" },
  {
    id: "mint",
    label: "Mint",
    filter: "hue-rotate(85deg) saturate(0.82) brightness(1.05)",
    swatch: "#6ecf9a",
  },
  {
    id: "sky",
    label: "Sky",
    filter: "hue-rotate(178deg) saturate(0.9)",
    swatch: "#6fb8d8",
  },
  {
    id: "rose",
    label: "Rose",
    filter: "hue-rotate(315deg) saturate(1.12)",
    swatch: "#e48da8",
  },
  {
    id: "grape",
    label: "Grape",
    filter: "hue-rotate(245deg) saturate(0.78)",
    swatch: "#a38ada",
  },
  {
    id: "charcoal",
    label: "Charcoal",
    filter: "grayscale(0.82) brightness(0.92)",
    swatch: "#7f8792",
  },
  {
    id: "butter",
    label: "Butter",
    filter: "hue-rotate(28deg) saturate(1.2) brightness(1.08)",
    swatch: "#e8c36a",
  },
  {
    id: "peach",
    label: "Peach",
    filter: "hue-rotate(338deg) saturate(0.92) brightness(1.04)",
    swatch: "#e9a58b",
  },
];

export function skinFilter(id: string): string {
  return catSkins.find((skin) => skin.id === id)?.filter ?? "none";
}

export function skinSwatch(id: string): string {
  return catSkins.find((skin) => skin.id === id)?.swatch ?? "#b97a46";
}

export const spriteFrames: Record<AgentBehavior, string[]> = {
  working: [
    "/sprites/cat/working-0.png",
    "/sprites/cat/working-1.png",
    "/sprites/cat/working-2.png",
    "/sprites/cat/working-3.png",
    "/sprites/cat/working-4.png",
  ],
  idle: [
    "/sprites/cat/idle-0.png",
    "/sprites/cat/idle-1.png",
    "/sprites/cat/idle-2.png",
    "/sprites/cat/idle-3.png",
  ],
  eating: [
    "/sprites/cat/eating-0.png",
    "/sprites/cat/eating-1.png",
    "/sprites/cat/eating-2.png",
    "/sprites/cat/eating-3.png",
  ],
  walking: [
    "/sprites/cat/walking-0.png",
    "/sprites/cat/walking-1.png",
    "/sprites/cat/walking-2.png",
    "/sprites/cat/walking-3.png",
    "/sprites/cat/walking-4.png",
  ],
  sleep: ["/sprites/cat/sleep-0.png"],
  lovely: ["/sprites/cat/lovely-0.png"],
  ideas: ["/sprites/cat/ideas-0.png"],
};

export const frameDuration: Record<AgentBehavior, number> = {
  working: 340,
  idle: 680,
  eating: 380,
  walking: 120,
  sleep: 1000,
  lovely: 1000,
  ideas: 1000,
};
