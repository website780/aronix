/**
 * Chapter 05 — the 48 V magnetic track, 25 mm series.
 * Sizes, wattages and options are from the Aronix Indoor catalogue, Oct 2026,
 * pp. 130–138 (Magnetic Range).
 *
 * Assumptions to confirm with Aronix:
 * - drivers are sized at 80 % of their rating, a common margin for LED drivers;
 * - linear, laser and wallwasher modules sit on straight track only (the
 *   catalogue shows curved modules for the round series, not for the ARC).
 */

export type ModuleType = "spot" | "laser" | "linear" | "wallwasher";
export type LayoutId = "straight" | "corner" | "loop";
export type Mounting = "surface" | "concealed";
export type Finish = "black" | "white";

export type ModuleSize = {
  /** watts */
  w: number;
  /** footprint along the track, metres */
  len: number;
  /** catalogue dimensions */
  dims: string;
};

export type ModuleSpec = {
  name: string;
  /** one line on what it is for */
  note: string;
  sizes: ModuleSize[];
  /** index of the size a new module starts at */
  def: number;
};

export const MODULE_ORDER: ModuleType[] = ["spot", "laser", "linear", "wallwasher"];

export const MODULES: Record<ModuleType, ModuleSpec> = {
  spot: {
    name: "Track light",
    note: "Aimable accent",
    sizes: [
      { w: 7, len: 0.07, dims: "Ø35 × 80 mm" },
      { w: 12, len: 0.07, dims: "Ø45 × 100 mm" },
      { w: 18, len: 0.07, dims: "Ø55 × 111 mm" },
    ],
    def: 1,
  },
  laser: {
    name: "Laser",
    note: "Deep recessed, anti-glare",
    sizes: [
      { w: 6, len: 0.112, dims: "112 × 22 × 25 mm" },
      { w: 12, len: 0.22, dims: "220 × 22 × 25 mm" },
      { w: 18, len: 0.35, dims: "350 × 22 × 25 mm" },
    ],
    def: 1,
  },
  linear: {
    name: "Linear profile",
    note: "Prismatic diffuser",
    sizes: [
      { w: 15, len: 0.3, dims: "300 × 22 × 25 mm" },
      { w: 30, len: 0.6, dims: "600 × 22 × 25 mm" },
      { w: 45, len: 0.9, dims: "900 × 22 × 25 mm" },
    ],
    def: 1,
  },
  wallwasher: {
    name: "Wallwasher",
    note: "Washes the wall evenly",
    sizes: [
      { w: 6, len: 0.112, dims: "112 × 22 × 100 mm" },
      { w: 12, len: 0.22, dims: "220 × 22 × 100 mm" },
    ],
    def: 1,
  },
};

/** ARC radius, metres */
export const ARC_R = 0.3;

/**
 * A layout is a path drawn like a turtle: run 0, turn 1, run 1, turn 2, …
 * Every layout has the same four runs and four turns, so one layout bends into
 * the next by easing the numbers.
 */
export type Layout = {
  id: LayoutId;
  name: string;
  /** short line under the name */
  detail: string;
  /** straight runs, metres (catalogue lengths: 1, 2 and 3 m) */
  runs: [number, number, number, number];
  /** turn after each run, degrees (90° = one ARC) */
  turns: [number, number, number, number];
  /** bill of track, for the summary and the enquiry */
  bill: string;
  closed: boolean;
};

export const LAYOUTS: Layout[] = [
  {
    id: "straight",
    name: "Straight",
    detail: "3 m run",
    runs: [3, 0, 0, 0],
    turns: [0, 0, 0, 0],
    bill: "3 m track · 2 end caps",
    closed: false,
  },
  {
    id: "corner",
    name: "Corner",
    detail: "2 m + ARC + 1 m",
    runs: [2, 1, 0, 0],
    turns: [90, 0, 0, 0],
    bill: "2 m + 1 m track · 1 ARC · 2 end caps",
    closed: false,
  },
  {
    id: "loop",
    name: "Loop",
    detail: "4 ARC, 2.6 × 1.6 m",
    runs: [2, 1, 2, 1],
    turns: [90, 90, 90, 90],
    bill: "2 × 2 m + 2 × 1 m track · 4 ARC",
    closed: true,
  },
];

export const layoutOf = (id: LayoutId) => LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];

/** total track length, metres */
export const trackLength = (l: Layout) =>
  l.runs.reduce((a, b) => a + b, 0) + l.turns.reduce((a, t) => a + (t * Math.PI * ARC_R) / 180, 0);

export type Placed = { id: number; type: ModuleType; size: number };

/** gap kept between modules and at the ends of a run, metres */
const GAP = 0.05;
/** modules stop short of track ends and ARC joints */
const MARGIN = 0.04;

/** where each run starts along the path, and how much of it takes modules */
function runsOf(l: Layout) {
  const out: { start: number; len: number }[] = [];
  let s = 0;
  for (let i = 0; i < 4; i++) {
    out.push({ start: s + MARGIN, len: Math.max(0, l.runs[i] - 2 * MARGIN) });
    s += l.runs[i] + (l.turns[i] * Math.PI * ARC_R) / 180;
  }
  return out;
}

const footprint = (m: Placed) => MODULES[m.type].sizes[m.size].len;

/**
 * Where every module sits along the track (metres from the start of the path),
 * or null if they don't all fit. Each module goes to the run with the most room
 * left; wallwashers take a run parallel to the back wall when one has room.
 * Inside a run modules keep the order they were added and spread out evenly.
 */
export function placeModules(l: Layout, modules: Placed[]): Map<number, number> | null {
  const runs = runsOf(l);
  const members: Placed[][] = runs.map(() => []);
  const used = runs.map(() => 0);
  const room = (r: number, extra: number) => runs[r].len - used[r] - extra - GAP * (members[r].length + 2);

  for (const m of modules) {
    const fp = footprint(m);
    let best = -1;
    // wallwashers face the back wall, so they take a run parallel to it
    const wallRun = m.type === "wallwasher" ? [0, 2].find((r) => runs[r].len > 0 && room(r, fp) >= 0) : undefined;
    if (wallRun !== undefined) best = wallRun;
    else {
      let bestRoom = -Infinity;
      runs.forEach((_, r) => {
        const left = room(r, fp);
        if (left >= 0 && left > bestRoom + 1e-6) {
          bestRoom = left;
          best = r;
        }
      });
    }
    if (best < 0) return null;
    members[best].push(m);
    used[best] += fp;
  }

  const at = new Map<number, number>();
  runs.forEach((run, r) => {
    const list = members[r];
    if (!list.length) return;
    const g = (run.len - used[r]) / (list.length + 1);
    let s = run.start + g;
    for (const m of list) {
      const fp = footprint(m);
      at.set(m.id, s + fp / 2);
      s += fp + g;
    }
  });
  return at;
}

export const totalWatts = (modules: Placed[]) =>
  modules.reduce((a, m) => a + MODULES[m.type].sizes[m.size].w, 0);

/** 48 V supplies come in 100 W and 200 W; each is loaded to 80 % at most */
export function driverFor(watts: number) {
  if (watts <= 0) return "—";
  if (watts <= 80) return "1 × 100 W";
  if (watts <= 160) return "1 × 200 W";
  return `${Math.ceil(watts / 160)} × 200 W`;
}

/** "2 × Linear profile 30 W (600 mm)" lines, grouped and in palette order */
export function moduleLines(modules: Placed[]) {
  const counts = new Map<string, { n: number; type: ModuleType; size: number }>();
  for (const m of modules) {
    const k = `${m.type}:${m.size}`;
    const c = counts.get(k);
    if (c) c.n++;
    else counts.set(k, { n: 1, type: m.type, size: m.size });
  }
  return [...counts.values()]
    .sort((a, b) => MODULE_ORDER.indexOf(a.type) - MODULE_ORDER.indexOf(b.type) || a.size - b.size)
    .map(({ n, type, size }) => {
      const spec = MODULES[type];
      const sz = spec.sizes[size];
      return `${n} × ${spec.name} ${sz.w} W (${sz.dims})`;
    });
}

/** the composition the section assembles as it arrives — after the catalogue's ARC lounge */
export const ARRIVAL: { layout: LayoutId; modules: Omit<Placed, "id">[] } = {
  layout: "loop",
  modules: [
    { type: "wallwasher", size: 1 },
    { type: "linear", size: 1 },
    { type: "spot", size: 1 },
    { type: "spot", size: 1 },
    { type: "linear", size: 1 },
    { type: "wallwasher", size: 1 },
    { type: "spot", size: 1 },
    { type: "laser", size: 1 },
    { type: "spot", size: 1 },
  ],
};

/** the most modules the 3D view lights at once */
export const MAX_MODULES = 14;

export const TRACK_FACTS = [
  ["2 mm", "heavy-gauge walls"],
  ["1.2 kg/m", "solid aluminium"],
  ["4-wire", "channel, ready for control"],
] as const;
