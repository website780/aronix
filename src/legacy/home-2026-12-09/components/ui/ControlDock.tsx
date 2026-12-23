"use client";

import { useId, useMemo } from "react";
import { useLight } from "@/legacy/home-2026-12-09/lib/light-store";
import { SCENES } from "@/legacy/home-2026-12-09/content/room";
import { KELVIN_MAX, KELVIN_MIN, kelvinGradient, kelvinMood } from "@/legacy/home-2026-12-09/lib/kelvin";
import { LightSwitch } from "./LightSwitch";

/** Smart Control panel: scenes, dimmer, colour temperature, power. */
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
          <p className="eyebrow !text-[10px]">Smart Control</p>
          <p className="mt-1 text-[13px] font-light text-bone/80">One touch. Every luminaire.</p>
        </div>
        <LightSwitch size="sm" label="Room lights" />
      </div>

      <div role="radiogroup" aria-label="Scenes" className="mt-5 flex flex-wrap gap-1.5">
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

      <div className="mt-6">
        <div className="flex items-baseline justify-between">
          <label htmlFor={dimId} className="eyebrow !text-[10px]">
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

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={kId} className="eyebrow whitespace-nowrap !text-[10px]">
            <span className="sm:hidden">Kelvin</span>
            <span className="hidden sm:inline">Colour temperature</span>
          </label>
          <span className="readout whitespace-nowrap">
            {Math.round(kelvin / 50) * 50}K <span className="text-bone/45">· {kelvinMood(kelvin)}</span>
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

      <p className="mt-5 border-t border-line pt-4 text-[11px] leading-relaxed text-bone/45">
        Tunable 1800–4000K COBs · DALI DT6 / DT8 · app, remote, touch panel or switch.
      </p>
    </div>
  );
}
