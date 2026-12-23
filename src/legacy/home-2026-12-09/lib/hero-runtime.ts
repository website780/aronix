/**
 * Per-frame values written by the GSAP scroll timeline and read by the WebGL
 * frame loop. Plain mutable object on purpose — no React re-renders.
 */
export const heroRuntime = {
  /** 0..1 how much of the linear profile has lit up */
  draw: 0,
  /** ignition of each downlight (ROOM.downlights order) */
  d0: 0,
  d1: 0,
  d2: 0,
  d3: 0,
  d4: 0,
  d5: 0,
  /** slow pull-back of the camera */
  zoom: 1.14,
};

export type HeroRuntime = typeof heroRuntime;

/** Imperative hooks the hero registers so other UI (header switch) can drive it. */
export const heroApi: {
  /** scroll to the point where the room is fully lit */
  goLit: (() => void) | null;
} = { goLit: null };
