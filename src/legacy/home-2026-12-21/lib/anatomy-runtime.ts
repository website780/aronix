import type { BodyFinish, ReflectorFinish } from "@/legacy/home-2026-12-21/content/anatomy";

/**
 * Mutable bridge between the chapter 02 UI (GSAP tweens, pointer handlers) and
 * the WebGL frame loop. Never put this in React state.
 */
export const anatomyRuntime = {
  /** 0 assembled → 1 fully exploded */
  explode: 0,
  /** 0 floating product pose → 1 installed, seen from below */
  install: 0,
  /** 0 → 1 the ceiling closes around the trim */
  ceiling: 0,
  /** 0 → 1 the COB switches on */
  ignite: 0,
  /** visibility of the part markers */
  markers: 0,

  /** part under a hovered/focused marker, -1 for none */
  markerHover: -1,
  /** part opened by a click or tap, -1 for none */
  pinned: -1,
  /** pointer over the 3D stage, in the view's NDC */
  pointer: { x: 0, y: 0, inside: false },
  /** a tap/click on the stage that the frame loop should resolve to a part */
  tap: false,
  /** horizontal drag velocity (rad/s) added to the idle spin */
  dragVelocity: 0,

  /** the copy sits under the stage (phones, portrait tablets): centre the model */
  stacked: false,
  /** share of the stage's width left free beside the copy (1 when stacked) */
  frameFit: 0.58,

  body: "white" as BodyFinish,
  reflector: "chrome" as ReflectorFinish,

  /** DOM the frame loop positions */
  markerEls: [] as (HTMLElement | null)[],
  cardEl: null as HTMLElement | null,
  leadEl: null as SVGLineElement | null,
  /** called by the frame loop when the described part changes */
  onActive: null as ((index: number) => void) | null,
};
