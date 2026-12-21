"use client";

import { useLight, selectLit } from "@/legacy/home-2026-12-21/lib/light-store";
import { flipLights } from "@/legacy/home-2026-12-21/lib/light-actions";

type Props = {
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
};

/** A wall-plate rocker. Every instance drives the same circuit. */
export function LightSwitch({ size = "md", className = "", label = "Lights" }: Props) {
  const lit = useLight(selectLit);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={lit}
      aria-label={`${label}: ${lit ? "on" : "off"}`}
      onClick={flipLights}
      className={`switch switch--${size} ${className}`}
    >
      <span className="switch__plate" aria-hidden>
        <span className="switch__paddle">
          <span className="switch__led" />
        </span>
      </span>
    </button>
  );
}
