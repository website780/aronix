/**
 * Hero room — the single source of truth for the stock photo's light layout,
 * the scroll timeline windows and the Smart Control scenes.
 *
 * All image coordinates are 0..1 with the origin at the TOP-LEFT of the photo
 * (as measured in an image editor). The shader flips them.
 *
 * Prototype note: the photo is a stock image of a grand hotel lobby lounge
 * (Pexels #17264519), graded to evening. In the final build each fixture
 * becomes a separately rendered light pass from Blender, or Aronix's own
 * project photography.
 */

export type GroupId = "linear" | "left" | "right";

export type Downlight = {
  id: string;
  /** left / right side of the lobby */
  group: Exclude<GroupId, "linear">;
  /** trim position on the ceiling */
  trim: [number, number];
  /** where its light lands: centre x, centre y, radius x, radius y */
  pool: [number, number, number, number];
};

export const ROOM = {
  src: {
    lg: "/images/stock/hotel-lobby.webp",
    sm: "/images/stock/hotel-lobby-1280.webp",
  },
  aspect: 2560 / 1707,
  /** which part of the photo stays centred when the viewport crops it */
  focus: [0.5, 0.42] as [number, number],
  /**
   * how far the lit fittings' bounce fills the whole room. The photo is
   * already graded to evening, so with every fitting on it shows almost as
   * graded; the pools and coves lead while the room comes up.
   */
  bounce: 2.8,

  /** front → back within each group; the timeline ignites back → front */
  downlights: [
    { id: "L1", group: "left", trim: [0.172, 0.105], pool: [0.17, 0.74, 0.15, 0.26] },
    { id: "L2", group: "left", trim: [0.231, 0.196], pool: [0.28, 0.64, 0.12, 0.2] },
    { id: "L3", group: "left", trim: [0.424, 0.285], pool: [0.42, 0.6, 0.1, 0.15] },
    { id: "R1", group: "right", trim: [0.824, 0.108], pool: [0.83, 0.74, 0.15, 0.26] },
    { id: "R2", group: "right", trim: [0.761, 0.197], pool: [0.72, 0.64, 0.12, 0.2] },
    { id: "R3", group: "right", trim: [0.568, 0.285], pool: [0.58, 0.6, 0.1, 0.15] },
  ] satisfies Downlight[],

  /** the two ceiling coves (customised profile), each drawn from the front of the lobby inwards */
  linear: {
    paths: [
      [
        [0.099, 0.089],
        [0.17, 0.18],
        [0.242, 0.271],
        [0.089, 0.27],
      ],
      [
        [0.904, 0.09],
        [0.834, 0.174],
        [0.76, 0.266],
        [0.911, 0.271],
      ],
    ] as [number, number][][],
  },

  /** glazing that keeps its own light when the room is off: x0, y0, x1, y1 (none in this view, so parked off the photo) */
  windows: [
    [-2, -2, -1.9, -1.9],
    [-2, -2, -1.9, -1.9],
  ] as [number, number, number, number][],

  /**
   * product callouts pinned to the photo, in reveal order. `side` is where
   * the label sits; a tag whose dot lands up by the nav, or whose label won't
   * fit, hangs below or hides (FixtureTags). `alt` is a second fitting of the
   * same kind nearer the middle of the photo, used when the first is cropped
   * off (phones and portrait tablets only see the centre of the lobby).
   */
  tags: [
    {
      id: "pinnacle",
      at: [0.231, 0.196] as [number, number],
      name: "Pinnacle COB",
      meta: "Hotel series · UGR < 19",
      side: "right" as const,
      /** downlight L3, the inner left one */
      alt: { at: [0.424, 0.285] as [number, number], side: "below" as const },
    },
    {
      /** the corner of the left cove */
      id: "profile",
      at: [0.242, 0.271] as [number, number],
      name: "Customised Profile",
      meta: "Linear · 24V · 3000K",
      side: "below" as const,
    },
    {
      id: "zenium",
      at: [0.761, 0.197] as [number, number],
      name: "Zenium Trimless",
      meta: "COB · 12W · CRI 95+",
      side: "left" as const,
      /** downlight R3, the inner right one */
      alt: { at: [0.568, 0.285] as [number, number], side: "below" as const },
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
  /** product callouts in and out */
  tags: [0.49, 0.66],
  /** the Smart Control panel */
  dock: 0.78,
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
