/**
 * Mutable bridge between chapter 06's controls and its WebGL frame loop.
 * The time is written every frame while the evening plays, so it never goes
 * through React state.
 */
export const villaRuntime = {
  /** minutes after 17:00 */
  time: 40,
  /** series index shown alone (-1: all) */
  solo: -1,
  /** series index the camera leans toward on narrow screens (-1: none) */
  focus: -1,
  /** one marker per series, placed by the frame loop */
  markers: [] as (HTMLElement | null)[],
};

export function setVilla(patch: Partial<Pick<typeof villaRuntime, "time" | "solo" | "focus">>) {
  Object.assign(villaRuntime, patch);
}

export function setVillaMarker(i: number, el: HTMLElement | null) {
  villaRuntime.markers[i] = el;
}
