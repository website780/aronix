import type { Finish, LayoutId, ModuleType, Mounting } from "@/legacy/home-2026-12-09/content/track";

export type RuntimeModule = {
  id: number;
  type: ModuleType;
  size: number;
  /** target position along the track, metres from the path's start */
  s: number;
};

/**
 * Mutable bridge between chapter 05's controls and its WebGL frame loop.
 * The frame loop eases toward these targets; never put this in React state.
 */
export const trackRuntime = {
  layout: "straight" as LayoutId,
  mounting: "surface" as Mounting,
  finish: "black" as Finish,
  modules: [] as RuntimeModule[],
  /** module picked in the panel or on the track (-1: none) */
  selected: -1,
  /** module under the pointer in the panel (-1: none) */
  hover: -1,
  /** pointer over the 3D stage, in NDC */
  pointer: { x: 0, y: 0, inside: false },
  /** module under the pointer on the stage, written by the frame loop */
  hit: -1,
  /** DOM the frame loop updates */
  stage: null as HTMLElement | null,
  label: null as HTMLElement | null,
};

/** hand the controls' state to the frame loop */
export function setTrack(patch: Partial<Pick<typeof trackRuntime, "layout" | "mounting" | "finish" | "modules" | "selected">>) {
  Object.assign(trackRuntime, patch);
}
