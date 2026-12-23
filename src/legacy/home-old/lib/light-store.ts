import { create } from "zustand";
import { sceneById, type SceneId } from "@/legacy/home-old/content/room";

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
  /** the scene on the panel, and the photo the hero shows; the sliders adjust it without leaving it */
  scene: SceneId;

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
  /** choose a scene, or choose the current one again to undo the sliders */
  applyScene: (id: SceneId) => void;
  setIgnited: (v: boolean) => void;
  setReady: (v: boolean) => void;
  setIntroDone: (v: boolean) => void;
  setViewVisible: (id: string, v: boolean) => void;
  setWebgl: (v: boolean) => void;
};

const first = sceneById("morning");

export const useLight = create<LightState>((set) => ({
  power: true,
  dimmer: first.dimmer,
  kelvin: first.kelvin,
  scene: first.id,

  ignited: false,
  ready: false,
  introDone: false,
  views: { hero: true },
  webgl: true,

  setPower: (power) => set({ power }),
  setDimmer: (dimmer) => set({ dimmer, power: dimmer > 0.01 }),
  setKelvin: (kelvin) => set({ kelvin }),
  applyScene: (id) => {
    const s = sceneById(id);
    set({ scene: s.id, dimmer: s.dimmer, kelvin: s.kelvin, power: true });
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
