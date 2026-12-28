import type { CSSProperties } from "react";
import type { FactIconId } from "@/content/pages";

/** how bright a drawing's light is once on, and its colour where that is the point */
const o = (v: number, fill?: string) => ({ "--o": v, ...(fill ? { fill } : null) }) as CSSProperties;

/**
 * The line drawing above each fact on the inner pages, one per fact, in the
 * same hand as the homepage's (sections/Why): the fitting and the place in
 * line, the light (`.lt`) as a warm fill that switches on.
 */
export function FactIcon({ id }: { id: FactIconId }) {
  return (
    <svg className="w-ico" viewBox="0 0 96 72" aria-hidden>
      {DRAWINGS[id]}
    </svg>
  );
}

const DRAWINGS: Record<FactIconId, React.ReactNode> = {
  // rain on a wall light, and water at its foot
  weather: (
    <>
      <path className="lt" d="M38 34 H58 L70 60 H26 Z" />
      <path d="M32 34 C32 25 39 20 48 20 S64 25 64 34 Z" />
      <path d="M20 6 L16 15 M36 4 L32 13 M66 4 L62 13 M82 6 L78 15 M18 24 L14 33 M80 24 L76 33" />
      <path d="M8 63 Q14 58 20 63 T32 63 T44 63 T56 63 T68 63 T80 63 T92 63" />
    </>
  ),
  // the sun just down: one warm white over the whole site
  evening: (
    <>
      <path className="lt" d="M30 54 A18 18 0 0 1 66 54 Z" style={o(0.6)} />
      <path d="M30 54 A18 18 0 0 1 66 54" />
      <path d="M8 54 H88 M26 62 H70 M38 69 H58" />
      <path d="M48 28 V18 M29.6 35.6 L22.5 28.5 M66.4 35.6 L73.5 28.5" />
    </>
  ),
  // from one light in the ground, the narrowest beam inside the widest
  beams: (
    <>
      <path className="lt" d="M48 60 L10 38 A44 44 0 0 1 86 38 Z" style={o(0.22)} />
      <path className="lt" d="M46.5 60 L45 8 H51 L49.5 60 Z" style={o(0.75)} />
      <path className="lt-edge" d="M48 60 L10 38 M48 60 L86 38" />
      <path d="M22 45 A30 30 0 0 1 74 45" strokeDasharray="1.5 3" />
      <path d="M8 60 H42 M54 60 H88 M42 60 V66 H54 V60 Z" />
    </>
  ),
  // the driver, its low-voltage lead and the light on the end of it
  voltage: (
    <>
      <path className="lt" d="M70 34 L64 8 H92 L86 34 Z" />
      <rect x="6" y="22" width="34" height="28" />
      <path d="M25 27 L18 37 H28 L21 46" />
      <path d="M40 36 H50 C60 36 54 60 64 60 H78 V46" />
      <rect x="70" y="34" width="16" height="12" />
    </>
  ),
  // three lamps, from warm to cool
  kelvin: (
    <>
      <path className="lt" d="M12 26 H24 L30 60 H6 Z" style={o(0.75, "#ffa552")} />
      <path className="lt" d="M42 26 H54 L60 60 H36 Z" style={o(0.9, "#ffdca8")} />
      <path className="lt" d="M72 26 H84 L90 60 H66 Z" style={o(0.95, "#f6f8ff")} />
      <path d="M6 8 H90 M18 8 V18 M48 8 V18 M78 8 V18 M6 60 H90" />
      <path d="M12 26 L14 18 H22 L24 26 Z M42 26 L44 18 H52 L54 26 Z M72 26 L74 18 H82 L84 26 Z" />
    </>
  ),
  // stone, wood, fabric and skin under one lamp, each its own colour
  colour: (
    <>
      <path className="lt" d="M42 14 H54 L86 44 H10 Z" style={o(0.34)} />
      <path d="M8 8 H88" />
      <rect x="42" y="8" width="12" height="6" />
      <rect x="10" y="44" width="16" height="20" style={{ fill: "#b8ad9c", stroke: "none" }} />
      <rect x="30" y="44" width="16" height="20" style={{ fill: "#9a643c", stroke: "none" }} />
      <rect x="50" y="44" width="16" height="20" style={{ fill: "#922a3a", stroke: "none" }} />
      <rect x="70" y="44" width="16" height="20" style={{ fill: "#d0967a", stroke: "none" }} />
    </>
  ),
  // a deep recess: the eye sits outside the cut-off and never sees the source
  glare: (
    <>
      <path className="lt" d="M43 16 H53 L68 60 H28 Z" style={o(0.34)} />
      <path d="M8 16 H40 M56 16 H88 M8 60 H88" />
      <path d="M40 16 L42 4 H54 L56 16" />
      <path className="lt-edge" d="M48 5 L30 60" strokeDasharray="2 3" />
      <path d="M23 38 L37 25" strokeDasharray="1.5 3" />
      <path d="M8 44 Q15 36 22 44 Q15 52 8 44 Z" />
      <circle cx="15" cy="44" r="2.2" className="dot" />
    </>
  ),
  // one room: soft light everywhere, a pool on the table, a beam on the picture
  layers: (
    <>
      <path className="lt" d="M8 8 H88 V62 H8 Z" style={o(0.16)} />
      <path className="lt" d="M23 28 H33 L43 48 H13 Z" style={o(0.75)} />
      <path className="lt" d="M68 14 H74 L86 46 H56 Z" style={o(0.6)} />
      <path d="M8 8 H88 M8 62 H88 M28 8 V21" />
      <path d="M22 28 L25 21 H31 L34 28 Z M11 48 H45 M16 48 V62 M40 48 V62" />
      <rect x="67" y="8" width="8" height="6" />
      <rect x="61" y="26" width="20" height="16" />
    </>
  ),
};
