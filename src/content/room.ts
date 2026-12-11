/**
 * Hero room — the single source of truth for the stock photo's light layout,
 * the scroll timeline windows and the Smart Control scenes.
 *
 * All image coordinates are 0..1 with the origin at the TOP-LEFT of the photo
 * (as measured in an image editor). The shader flips them.
 *
 * Prototype note: the photo is a stock image (Pexels #23916869). In the final
 * build each fixture becomes a separately rendered light pass from Blender.
 */

export type GroupId = "linear" | "left" | "right";

export type Downlight = {
  id: string;
  group: Exclude<GroupId, "linear">;
  /** trim position on the ceiling */
  trim: [number, number];
  /** where its light lands: centre x, centre y, radius x, radius y */
  pool: [number, number, number, number];
};

export const ROOM = {
  src: {
    lg: "/images/stock/living-night.webp",
    sm: "/images/stock/living-night-1280.webp",
  },
  aspect: 2560 / 1920,
  /** which part of the photo stays centred when the viewport crops it */
  focus: [0.5, 0.44] as [number, number],

  downlights: [
    { id: "L1", group: "left", trim: [0.127, 0.052], pool: [0.09, 0.66, 0.17, 0.42] },
    { id: "L2", group: "left", trim: [0.214, 0.136], pool: [0.21, 0.6, 0.11, 0.22] },
    { id: "L3", group: "left", trim: [0.271, 0.193], pool: [0.3, 0.52, 0.09, 0.17] },
    { id: "R1", group: "right", trim: [0.804, 0.036], pool: [0.89, 0.5, 0.16, 0.44] },
    { id: "R2", group: "right", trim: [0.752, 0.126], pool: [0.8, 0.62, 0.12, 0.22] },
    { id: "R3", group: "right", trim: [0.718, 0.188], pool: [0.7, 0.54, 0.09, 0.17] },
  ] satisfies Downlight[],

  /** linear runs (one or two, four points each); here the L-shaped customised profile, drawn left → right */
  linear: {
    paths: [
      [
        [0.148, -0.01],
        [0.35, 0.229],
        [0.657, 0.226],
        [0.752, -0.01],
      ],
    ] as [number, number][][],
  },

  /** glazing: x0, y0, x1, y1 — city lights stay on when the room is off */
  windows: [
    [0.295, 0.385, 0.72, 0.6],
    [0.175, 0.41, 0.235, 0.55],
  ] as [number, number, number, number][],

  /**
   * product callouts pinned to the photo, in reveal order. Pinned to the
   * fittings nearest the middle of the photo (L3, R3) so they stay in the
   * crop on wide screens too. `side` is where the label sits; a tag whose
   * dot lands up by the nav hangs its label below instead (FixtureTags).
   */
  tags: [
    {
      id: "pinnacle",
      at: [0.271, 0.193] as [number, number],
      name: "Pinnacle COB",
      meta: "Hotel series · UGR < 19",
      side: "right" as const,
    },
    {
      id: "profile",
      at: [0.5, 0.227] as [number, number],
      name: "Customised Profile",
      meta: "Linear · 24V · 3000K",
      side: "below" as const,
    },
    {
      id: "zenium",
      at: [0.718, 0.188] as [number, number],
      name: "Zenium Trimless",
      meta: "COB · 12W · CRI 95+",
      side: "left" as const,
    },
    {
      /** the curtain pocket above the window blind */
      id: "grazer",
      at: [0.64, 0.323] as [number, number],
      name: "Curtain Grazer",
      meta: "Flexible · 24V · IP65",
      side: "right" as const,
    },
  ],
} as const;

/** Scroll timeline (0..1 of the pinned hero) — edit timings here only. */
export const HERO_TIMELINE = {
  hintOut: 0.0,
  zoom: [0, 0.42],
  linearDraw: [0.04, 0.22],
  /** downlights ignite back → front, in pairs (indexes into ROOM.downlights) */
  ignite: [
    { at: 0.2, ids: [2, 5] },
    { at: 0.26, ids: [1, 4] },
    { at: 0.32, ids: [0, 3] },
  ],
  igniteDur: 0.05,
  /** progress at which the room counts as "lit" */
  litAt: 0.38,
  /* each statement's exit (0.06 + 0.02 stagger) ends before the next one enters,
     so two statements are never on screen together */
  beat1: [0.12, 0.4],
  beat2: [0.49, 0.66],
  beat3: 0.74,
  end: 1,
} as const;

export type SceneId =
  | "morning"
  | "task"
  | "reading"
  | "cosy"
  | "party"
  | "movie"
  | "night";

export type Scene = {
  id: SceneId;
  label: string;
  dimmer: number;
  kelvin: number;
  groups: Record<GroupId, number>;
};

/** One-touch scenes, as listed in the Aronix Smart Control catalogue pages. */
export const SCENES: Scene[] = [
  { id: "morning", label: "Morning", dimmer: 0.9, kelvin: 4000, groups: { linear: 0.7, left: 1, right: 1 } },
  { id: "task", label: "Task", dimmer: 1, kelvin: 4500, groups: { linear: 0.45, left: 1, right: 1 } },
  { id: "reading", label: "Reading", dimmer: 0.8, kelvin: 3000, groups: { linear: 0.12, left: 1, right: 0.15 } },
  { id: "cosy", label: "Cosy", dimmer: 0.62, kelvin: 2400, groups: { linear: 0.55, left: 0.35, right: 0.35 } },
  { id: "party", label: "Party", dimmer: 1, kelvin: 3000, groups: { linear: 1, left: 0.85, right: 0.85 } },
  { id: "movie", label: "Movie", dimmer: 0.42, kelvin: 2700, groups: { linear: 0.3, left: 0, right: 0.06 } },
  { id: "night", label: "Night", dimmer: 0.3, kelvin: 1800, groups: { linear: 0.14, left: 0, right: 0 } },
];
