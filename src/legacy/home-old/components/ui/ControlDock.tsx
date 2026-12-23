"use client";

import { useId, useMemo } from "react";
import { useLight } from "@/legacy/home-old/lib/light-store";
import { SCENES } from "@/legacy/home-old/content/room";
import { KELVIN_MAX, KELVIN_MIN, kelvinGradient, kelvinMood } from "@/legacy/home-old/lib/kelvin";
import { LightSwitch } from "./LightSwitch";

/**
 * Smart Control panel: scenes, dimmer, colour temperature, power. Each scene
 * brings its own photo and setting; the sliders then adjust that scene, and
 * choosing it again puts its setting back.
 */
export function ControlDock({ className = "" }: { className?: string }) {
  const dimmer = useLight((s) => s.dimmer);
  const kelvin = useLight((s) => s.kelvin);
  const scene = useLight((s) => s.scene);
  const power = useLight((s) => s.power);
  const setDimmer = useLight((s) => s.setDimmer);
  const setKelvin = useLight((s) => s.setKelvin);
  const applyScene = useLight((s) => s.applyScene);

  const dimId = useId();
  const kId = useId();
  const gradient = useMemo(() => kelvinGradient(), []);
  const dimPct = Math.round((power ? dimmer : 0) * 100);

  return (
    <div className={`dock ${className}`} role="group" aria-label="Smart Control">
      <div className="flex items-center justify-between gap-6">
        <div>
          <p className="eyebrow">Smart Control</p>
          <p className="mt-1 hidden text-[14px] text-white/80 sm:block">One touch. Every luminaire.</p>
        </div>
        <LightSwitch size="sm" label="Room lights" />
      </div>

      <div role="radiogroup" aria-label="Scenes" className="dock__scenes mt-3 flex flex-wrap gap-1.5 sm:mt-5">
        {SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={scene === s.id}
            onClick={() => applyScene(s.id)}
            className="chip"
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="dock__sliders mt-3 grid grid-cols-2 gap-x-5 sm:mt-5 lg:grid-cols-1 lg:gap-y-3">
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor={dimId} className="eyebrow">
              Dimmer
            </label>
            <span className="readout">{dimPct}%</span>
          </div>
          <input
            id={dimId}
            type="range"
            min={0}
            max={100}
            step={1}
            value={dimPct}
            onChange={(e) => setDimmer(Number(e.target.value) / 100)}
            className="range"
            style={{ ["--val" as string]: `${dimPct}%` }}
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={kId} className="eyebrow whitespace-nowrap">
              <span className="lg:hidden">Kelvin</span>
              <span className="hidden lg:inline">Colour temperature</span>
            </label>
            <span className="readout whitespace-nowrap">
              {Math.round(kelvin / 50) * 50}K <span className="hidden text-white/45 sm:inline">· {kelvinMood(kelvin)}</span>
            </span>
          </div>
          <input
            id={kId}
            type="range"
            min={KELVIN_MIN}
            max={KELVIN_MAX}
            step={50}
            value={kelvin}
            onChange={(e) => setKelvin(Number(e.target.value))}
            className="range range--kelvin"
            style={{ ["--track" as string]: gradient }}
          />
        </div>
      </div>

      <p className="mt-4 hidden border-t border-line pt-4 text-[14px] leading-relaxed text-white/45 lg:block">
        Tunable white over DALI DT8, Zigbee or Bluetooth · app, remote, touch panel or switch.
      </p>
    </div>
  );
}
