/**
 * Per-frame values written by the GSAP scroll timeline and read by the WebGL
 * frame loop. Plain mutable object on purpose — no React re-renders.
 */
export const heroRuntime = {
  /** 0..1 the dark bedroom's own light coming up */
  on: 0,
  /** 0..1 the opening film (or the curtains parting) into Morning */
  curtain: 0,
  /** slow pull-back of the camera */
  zoom: 1.14,
};

export type HeroRuntime = typeof heroRuntime;

/** Imperative hooks the hero registers so other UI (header switch) can drive it. */
export const heroApi: {
  /** scroll to the point where the room is fully lit */
  goLit: (() => void) | null;
} = { goLit: null };
