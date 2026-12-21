/**
 * Mutable bridge between chapter 03's controls and its WebGL frame loop.
 * The frame loop eases toward these targets; never put this in React state.
 */
export const beamRuntime = {
  /** beam angle in degrees (target) */
  beam: 24,
  /** ceiling height in metres (target) */
  ceiling: 3,
  /** 0 → 1 the fitting switches on as the section arrives */
  ignite: 0,
  /** DOM the frame loop positions: the Ø dimension on the wall */
  dimLine: null as SVGGElement | null,
  dimLabel: null as HTMLElement | null,
};
