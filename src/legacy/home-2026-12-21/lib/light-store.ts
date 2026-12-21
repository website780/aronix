import { create } from "zustand";
import { SCENES, type GroupId, type SceneId } from "@/legacy/home-2026-12-21/content/room";

/**
 * Shared light state. React components subscribe to it; the WebGL layer reads
 * it with getState() inside the frame loop (never through React renders).
 */
type LightState = {
  /** circuit on/off (the switch) */
  power: boolean;
  /** perceived brightness 0..1 (the dimmer) */
  dimmer: number;
  /** colour temperature in Kelvin */
  kelvin: number;
  /** per-group levels set by scenes */
  groups: Record<GroupId, number>;
  scene: SceneId | null;

  /** the scroll ignition sequence has finished */
  ignited: boolean;
  /** hero texture decoded / page can reveal */
  ready: boolean;
  /** loader has left the screen */
  introDone: boolean;
  /** which 3D sections are on screen → the canvas renders while any is */
  views: Record<string, boolean>;
  webgl: boolean;

  setPower: (v: boolean) => void;
  setDimmer: (v: number) => void;
  setKelvin: (v: number) => void;
  applyScene: (id: SceneId) => void;
  setIgnited: (v: boolean) => void;
  setReady: (v: boolean) => void;
  setIntroDone: (v: boolean) => void;
  setViewVisible: (id: string, v: boolean) => void;
  setWebgl: (v: boolean) => void;
};

export const useLight = create<LightState>((set) => ({
  power: true,
  dimmer: 0.86,
  kelvin: 3000,
  groups: { linear: 1, left: 1, right: 1 },
  scene: null,

  ignited: false,
  ready: false,
  introDone: false,
  views: { hero: true },
  webgl: true,

  setPower: (power) => set({ power }),
  setDimmer: (dimmer) => set({ dimmer, scene: null, power: dimmer > 0.01 }),
  setKelvin: (kelvin) => set({ kelvin, scene: null }),
  applyScene: (id) => {
    const s = SCENES.find((x) => x.id === id);
    if (!s) return;
    set({ scene: id, dimmer: s.dimmer, kelvin: s.kelvin, groups: { ...s.groups }, power: true });
  },
  setIgnited: (ignited) => set({ ignited }),
  setReady: (ready) => set({ ready }),
  setIntroDone: (introDone) => set({ introDone }),
  setViewVisible: (id, v) =>
    set((s) => (s.views[id] === v ? s : { views: { ...s.views, [id]: v } })),
  setWebgl: (webgl) => set({ webgl }),
}));

/** "Lights are on" as the visitor sees it. */
export const selectLit = (s: LightState) => s.power && s.ignited;

/** Some 3D section is on screen. */
export const selectAnyView = (s: LightState) => Object.values(s.views).some(Boolean);
