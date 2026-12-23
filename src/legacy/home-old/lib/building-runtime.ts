/**
 * Mutable bridge between the building section's UI (GSAP, pointer and list
 * handlers) and its WebGL frame loop. Never put this in React state.
 */
export const buildingRuntime = {
  /** per space: 0 dark → 1 switched on (the arrival sequence tweens these) */
  on: [0, 0, 0, 0, 0, 0, 0, 0],
  /** space under the pointer in the list, -1 for none */
  listHover: -1,
  /** space opened by a click or tap, -1 for none */
  pinned: -1,
  /** pointer over the 3D stage, in the view's NDC */
  pointer: { x: 0, y: 0, inside: false, touch: false },
  /** a click or tap on the stage that the frame loop resolves to a space */
  tap: false,

  /** the room names the frame loop places */
  labelEls: [] as (HTMLElement | null)[],
  /** the stage's pointer layer, whose cursor shows what can be picked */
  cursorEl: null as HTMLElement | null,
  /** called by the frame loop when the shown space changes */
  onActive: null as ((index: number) => void) | null,
  /** called by the frame loop when a tap on the stage lands (-1: on nothing) */
  onTap: null as ((index: number) => void) | null,
};
