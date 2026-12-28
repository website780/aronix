"use client";

import { useId } from "react";

/** a row of words, one of them on */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
  format = (v) => String(v),
  off,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  format?: (v: T) => string;
  /** an option the rest of the configuration rules out */
  off?: (v: T) => boolean;
}) {
  return (
    <div className="cz-field">
      <p className="cz-field__label">{label}</p>
      <div role="radiogroup" aria-label={label} className="mc-seg">
        {options.map((o) => (
          <button key={String(o)} type="button" role="radio" aria-checked={value === o} disabled={off?.(o)} onClick={() => onChange(o)}>
            {format(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** a slider with its value */
export function Slide({
  label,
  min,
  max,
  step,
  value,
  format,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="cz-field">
      <div className="cz-field__head">
        <label htmlFor={id} className="cz-field__label">
          {label}
        </label>
        <span className="cz-field__value">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range cz-range"
        style={{ ["--val" as string]: `${((value - min) / (max - min)) * 100}%` }}
      />
    </div>
  );
}
