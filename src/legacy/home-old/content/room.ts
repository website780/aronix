/**
 * Hero — the Smart Control scenes, one photograph each, and the scroll
 * timeline that opens the page on the first of them (Morning).
 *
 * All image coordinates are 0..1 with the origin at the TOP-LEFT of the photo
 * (as measured in an image editor). The shader flips them.
 *
 * Photos: the client's scene visuals (client-brief/2026-12-21), upscaled to
 * 2560 px for large screens with 1920 and 1280 px copies.
 */

export type SceneId = "morning" | "task" | "reading" | "cosy" | "party" | "movie" | "night";

/** a photo the hero can show: a scene's, or the dark bedroom Morning opens from */
export type PhotoId = SceneId | "before";

type Side = "left" | "right" | "below";

type Point = readonly [number, number];
/**
 * A part of the photo that keeps its own light (a window, a television): a
 * rectangle x0, y0, x1, y1, or four corners (top-left, top-right,
 * bottom-right, bottom-left) for a window seen in perspective.
 */
export type Keep = readonly [number, number, number, number] | readonly [Point, Point, Point, Point];

/** a keep as its four corners */
export function keepCorners(k: Keep): [Point, Point, Point, Point] {
  if (typeof k[0] !== "number") return [...(k as readonly [Point, Point, Point, Point])];
  const [x0, y0, x1, y1] = k as readonly [number, number, number, number];
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

export type Hotspot = {
  id: string;
  /** the fitting in the photo */
  at: [number, number];
  name: string;
  /** its setting in this scene */
  meta: string;
  /** where the label sits; it hangs below instead when that side won't fit */
  side: Side;
  /** the same kind of fitting nearer the middle, used when the first is cropped off (phones) */
  alt?: { at: [number, number]; side: Side };
};

export type Scene = {
  id: SceneId;
  label: string;
  /** what the Smart Control panel shows for the scene (as in the client's mock panels) */
  dimmer: number;
  kelvin: number;
  /** base path of the photo; sizes are `${photo}-1280.webp`, `-1920`, and `${photo}.webp` (2560) */
  photo: string;
  /**
   * which part of the photo stays in view on a phone, which sees about a
   * quarter of its width (wider screens ease towards the middle: cropFocus)
   */
  focus: [number, number];
  /**
   * light in the photo that isn't the fittings' (daylight, a city at night),
   * which stays when the visitor dims or switches off: 0..1 of the room
   */
  ambient: number;
  /** a part of the photo that keeps its own light (a window, a television) */
  keep?: Keep;
  hotspots: Hotspot[];
};

/** every scene photo is 16:9-ish (1672 × 941 at source) */
export const SCENE_ASPECT = 1672 / 941;

const OFF_PHOTO: [number, number, number, number] = [-2, -2, -1.9, -1.9];

/** One-touch scenes, in the order of the Smart Control panel. */
export const SCENES: Scene[] = [
  {
    id: "morning",
    label: "Morning",
    dimmer: 0.6,
    kelvin: 4000,
    photo: "/home-old/images/scenes/morning",
    focus: [0.82, 0.4],
    // the window keeps its daylight; the room answers the dimmer and Kelvin
    ambient: 0.18,
    keep: [
      [0.058, 0.045],
      [0.37, 0.2],
      [0.37, 0.73],
      [0.058, 0.86],
    ],
    hotspots: [
      {
        id: "downlight",
        at: [0.586, 0.103],
        name: "Aronix Recessed Downlight",
        meta: "4000K · 60%",
        side: "right",
        alt: { at: [0.807, 0.069], side: "below" },
      },
      {
        id: "panel",
        at: [0.897, 0.592],
        name: "Aronix Smart Touch Panel",
        meta: "One touch · Morning",
        side: "left",
      },
    ],
  },
  {
    id: "task",
    label: "Task",
    dimmer: 1,
    kelvin: 4500,
    photo: "/home-old/images/scenes/task",
    focus: [0.54, 0.4],
    ambient: 0.03,
    hotspots: [
      {
        id: "linear",
        at: [0.537, 0.376],
        name: "Suspended Linear Profile",
        meta: "4500K · 100%",
        side: "below",
      },
    ],
  },
  {
    id: "reading",
    label: "Reading",
    dimmer: 0.8,
    kelvin: 3000,
    photo: "/home-old/images/scenes/reading",
    focus: [0.66, 0.4],
    ambient: 0.03,
    hotspots: [
      {
        id: "spot",
        at: [0.739, 0.093],
        name: "Adjustable COB Spotlight",
        meta: "8° beam · 3000K · 30%",
        side: "left",
      },
    ],
  },
  {
    id: "cosy",
    label: "Cosy",
    dimmer: 0.62,
    kelvin: 2400,
    photo: "/home-old/images/scenes/cosy",
    focus: [0.68, 0.4],
    ambient: 0.03,
    hotspots: [
      {
        id: "grazer",
        at: [0.92, 0.16],
        name: "Curtain Grazer",
        meta: "Ceiling to floor · 2400K",
        side: "left",
        alt: { at: [0.89, 0.186], side: "left" },
      },
      { id: "cove", at: [0.11, 0.15], name: "Ceiling Cove", meta: "Linear profile · 2400K", side: "right" },
      { id: "cob", at: [0.6, 0.128], name: "COB Downlight", meta: "Recessed · 2400K", side: "right" },
      {
        id: "washers",
        at: [0.425, 0.219],
        name: "Wall Washers",
        meta: "Asymmetric · 2400K",
        side: "below",
        alt: { at: [0.769, 0.215], side: "below" },
      },
    ],
  },
  {
    id: "party",
    label: "Party",
    dimmer: 1,
    kelvin: 3000,
    photo: "/home-old/images/scenes/party",
    focus: [0.52, 0.4],
    ambient: 0.08,
    keep: [0.05, 0.17, 0.24, 0.65],
    hotspots: [
      { id: "cove", at: [0.58, 0.15], name: "RGB Ceiling Cove", meta: "Magenta · 100%", side: "right" },
      { id: "shelf", at: [0.478, 0.335], name: "RGB Shelf Lighting", meta: "Magenta · 100%", side: "left" },
      { id: "downlights", at: [0.442, 0.213], name: "Recessed Downlights", meta: "3000K · 100%", side: "left" },
    ],
  },
  {
    id: "movie",
    label: "Movie",
    dimmer: 0.42,
    kelvin: 2700,
    photo: "/home-old/images/scenes/movie",
    focus: [0.75, 0.4],
    ambient: 0.06,
    keep: [0.523, 0.128, 0.866, 0.503],
    hotspots: [
      {
        id: "screen",
        at: [0.885, 0.22],
        name: "Concealed RGB Strip",
        meta: "Blue to violet · behind the screen",
        side: "left",
        alt: { at: [0.7, 0.112], side: "below" },
      },
      {
        id: "console",
        at: [0.75, 0.685],
        name: "Concealed RGB Strip",
        meta: "Deep blue · under the console",
        side: "left",
      },
    ],
  },
  {
    id: "night",
    label: "Night",
    dimmer: 0.3,
    kelvin: 1800,
    photo: "/home-old/images/scenes/night",
    focus: [0.44, 0.55],
    ambient: 0.03,
    hotspots: [
      {
        id: "strip",
        at: [0.45, 0.79],
        name: "Concealed LED Strip",
        meta: "2200K · 5%",
        side: "right",
        alt: { at: [0.52, 0.753], side: "right" },
      },
    ],
  },
];

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Where the crop centres on a W×H screen: the scene's own focus on a phone,
 * easing to the middle of the photo as more of its width fits. Shared by the
 * shader and the hotspots so the points stay on their fittings.
 */
export function cropFocus(focus: readonly [number, number], W: number, H: number): [number, number] {
  const visible = Math.min(1, W / H / SCENE_ASPECT);
  return [focus[0] + (0.5 - focus[0]) * smooth(0.26, 0.95, visible), focus[1]];
}

export const sceneById = (id: SceneId) => SCENES.find((s) => s.id === id) ?? SCENES[0];

/** The dark bedroom Morning opens from: curtains closed, she taps the panel. */
export const BEFORE = {
  photo: "/home-old/images/scenes/morning-before",
  focus: SCENES[0].focus,
  ambient: 0.03,
  keep: OFF_PHOTO,
};

/**
 * The opening as film: the client's dark bedroom and Morning photos joined by
 * a Flow clip (she taps the panel, the downlights come up, the curtains open).
 * Scroll scrubs it; the Morning photo IS its last frame (morning*.webp were
 * exported from the clean master), so the photo takes over with no visible change.
 * From 0.5 s to the clip's last frame (8 s), the slow blink after 4.8 s played
 * three times faster; Veo's corner mark removed, motion-interpolated
 * from 24 to 60 fps (ffmpeg minterpolate, via 96); 1920 and 1280 px copies, a
 * keyframe every 3 frames so each seek decodes in a few milliseconds.
 */
export const FILM = {
  src: "/home-old/video/morning-open",
  /** frames a second of the web copies (motion-interpolated from the clip's 24, so a slow scroll still moves smoothly) */
  fps: 60,
  /** the film reaches its last frame here (0..1 of the curtain run); the photo then takes over */
  handoff: 0.97,
};

/**
 * Without the film (still loading, or no video), the dark bedroom's curtains part from a seam and gather to each side
 * (as in the client's reference video); daylight then fills the room.
 * x positions across the photo.
 */
export const CURTAIN = {
  seam: 0.22,
  /** where the curtains end, at the corner of the room */
  end: 0.435,
  /** how far each side gathers when fully open */
  left: 0.19,
  right: 0.15,
};

/**
 * Scroll timeline (0..1 of the pinned hero) — edit timings here only.
 * The hero is 350svh tall (305 on phones): 2.5 screens of scroll. The film
 * takes 0.9 of a screen; points and panel follow straight on, then a short hold.
 */
export const HERO_TIMELINE = {
  hintOut: 0.0,
  zoom: [0, 0.605],
  /** the bedroom's own light comes up, brightest first */
  on: [0.03, 0.23],
  /** the film plays (or the curtains part): dark bedroom → bright Morning */
  curtain: [0.245, 0.605],
  /** progress at which the room counts as "lit" */
  litAt: 0.43,
  /** the fittings' points appear (labels open on hover or tap) */
  tags: 0.6,
  /** the Smart Control panel */
  dock: 0.64,
  end: 1,
} as const;
