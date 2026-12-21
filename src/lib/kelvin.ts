/**
 * Colour-temperature helpers.
 * Kelvin → sRGB uses Tanner Helland's blackbody fit (good from ~1000K to 40000K).
 */

type RGB = [number, number, number];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Kelvin → sRGB, each channel 0..1 */
export function kelvinToSrgb(kelvin: number): RGB {
  const t = kelvin / 100;
  let r: number;
  let g: number;
  let b: number;

  if (t <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(t) - 161.1195681661;
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    b = 255;
  }
  return [clamp01(r / 255), clamp01(g / 255), clamp01(b / 255)];
}

const toLinear = (c: number) =>
  c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

/** Kelvin → linear RGB, each channel 0..1 */
export function kelvinToLinear(kelvin: number): RGB {
  const [r, g, b] = kelvinToSrgb(kelvin);
  return [toLinear(r), toLinear(g), toLinear(b)];
}

const luminance = ([r, g, b]: RGB) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/**
 * White-balance multiplier that re-tints a photo shot at `reference` K so it
 * reads as `kelvin` K. Normalised to keep luminance constant (dimming is
 * handled separately).
 */
export function kelvinTint(kelvin: number, reference = 3400): RGB {
  const a = kelvinToLinear(kelvin);
  const ref = kelvinToLinear(reference);
  const t: RGB = [a[0] / ref[0], a[1] / ref[1], a[2] / ref[2]];
  const l = luminance(t) || 1;
  return [t[0] / l, t[1] / l, t[2] / l];
}

/**
 * White-balance shift for a photo whose light was set to `from` K, so it reads
 * as `to` K. Softer than kelvinTint: the blackbody's empty blue channel below
 * ~1900K is lifted before dividing, each channel's change is capped (and blue
 * kept under green when warming, so low Kelvin reads amber, not pink), and
 * luminance is kept (dimming is handled separately).
 */
export function wbShift(to: number, from: number): RGB {
  const a = kelvinToLinear(to);
  const b = kelvinToLinear(from);
  const t = [0, 1, 2].map((i) => Math.min(2.4, Math.max(0.25, (a[i] + 0.06) / (b[i] + 0.06)))) as RGB;
  // warming, blue never stays above green: that reads pink, not candlelight
  if (to < from) t[2] = Math.min(t[2], t[1] * 0.8);
  const l = luminance(t) || 1;
  return [t[0] / l, t[1] / l, t[2] / l];
}

/** "r g b" (0–255) for use as `rgb(var(--lamp))` in CSS. Slightly lifted so 6000K still reads as light, not grey. */
export function kelvinCss(kelvin: number): string {
  const [r, g, b] = kelvinToSrgb(kelvin);
  const lift = (c: number) => Math.round(255 * (0.18 + 0.82 * c));
  return `${lift(r)} ${lift(g)} ${lift(b)}`;
}

/** Catalogue language: "Kelvin is emotion." */
export function kelvinMood(kelvin: number): string {
  if (kelvin < 2300) return "Candlelight";
  if (kelvin < 2850) return "Intimate";
  if (kelvin < 3350) return "Architectural";
  if (kelvin < 4300) return "Studio";
  return "Daylight";
}

export const KELVIN_MIN = 1800;
export const KELVIN_MAX = 6000;

/** CSS gradient that matches the real blackbody colours across the slider range. */
export function kelvinGradient(): string {
  const stops = [1800, 2200, 2700, 3000, 3500, 4000, 5000, 6000];
  const parts = stops.map((k) => {
    const pos = ((k - KELVIN_MIN) / (KELVIN_MAX - KELVIN_MIN)) * 100;
    return `rgb(${kelvinCss(k)}) ${pos.toFixed(1)}%`;
  });
  return `linear-gradient(90deg, ${parts.join(", ")})`;
}
