export type SwarnaModule = "palace" | "rangoli" | "arcade" | "greetings";

export type DockRoute = SwarnaModule | "learn" | "memes";

export type SceneMode = "midnight" | "dusk";

export type GreetingTheme = "crimson" | "midnight" | "emerald" | "ivory";

export type RangoliBrush = "gold" | "gulal" | "petal" | "diya" | "gem";

export interface SwarnaStorageData {
  awake?: boolean;
  mode?: SceneMode;
  eventDate?: string;
  lit?: number;
  wishes?: string[];
  rangoli?: string;
  seed?: number;
  skyBest?: number;
  flameBest?: number;
  coinBalance?: number;
}

export interface ShagunPayload {
  v: 1;
  s: string;
  r: string;
  b: string;
  t: GreetingTheme;
  c: 101 | 501 | 1001;
  g: {
    kind: "procedural";
    seed: number;
    symmetry: number;
    theme: GreetingTheme;
  } | null;
}

export interface RangoliPoint {
  x: number;
  y: number;
}

export interface RangoliStroke {
  points: RangoliPoint[];
  color: string;
  brush: RangoliBrush;
  size: number;
  intensity: number;
  n: number;
  mirror: boolean;
}
