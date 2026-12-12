/**
 * "Made to size": Aronix's customised profile lights. Products, sizes and
 * wattages are from the Indoor 2026 catalogue and the product datasheets in
 * public/datasheets (Donut Fitting p. 183, Hexagon Fitting pp. 185–186,
 * Customised Profile pp. 187–189).
 */

export type ShapeId = "rectangle" | "curve" | "ring" | "honeycomb";

export type Shape = {
  id: ShapeId;
  label: string;
  product: string;
  line: string;
  keys: string[];
  /** public/datasheets/<datasheet>.pdf */
  datasheet: string;
  pages: string;
};

export const SHAPES: Shape[] = [
  {
    id: "rectangle",
    label: "Rectangle",
    product: "Customised Profile",
    line: "Suspended rectangle and square formations in 35 × 75 or 50 × 75 mm aluminium extrusion, made to length.",
    keys: ["Made to size", "35 × 75 · 50 × 75 mm", "Imported · prismatic · high-efficiency"],
    datasheet: "customised-profile",
    pages: "187–189",
  },
  {
    id: "curve",
    label: "Curve",
    product: "Customised Profile",
    line: "The extrusion bent to a curve, recessed flush in the ceiling at 50 × 35 mm, or suspended.",
    keys: ["Bent to the drawing", "Recessed 50 × 35 mm", "Fixed or tunable"],
    datasheet: "customised-profile",
    pages: "187–189",
  },
  {
    id: "ring",
    label: "Ring",
    product: "Donut Fitting",
    line: "A suspended ring, lit on its underside and inner face, in eleven diameters from 300 to 2400 mm.",
    keys: ["Ø 300–2400 mm", "20–200 W", "Suspended"],
    datasheet: "donut-fitting",
    pages: "183",
  },
  {
    id: "honeycomb",
    label: "Honeycomb",
    product: "Hexagon Fitting",
    line: "Hexagons in five sizes, from 300 to 1200 mm, combined into honeycomb clusters.",
    keys: ["300–1200 mm", "20–100 W", "Clusters"],
    datasheet: "hexagon-fitting",
    pages: "185–186",
  },
];

/** Donut Fitting: diameter (mm) and power (W), from its datasheet */
export const DONUT_SIZES: [number, number][] = [
  [300, 20],
  [450, 30],
  [600, 40],
  [750, 48],
  [900, 60],
  [1200, 100],
  [1500, 120],
  [1800, 150],
  [2000, 180],
  [2100, 180],
  [2400, 200],
];

/** Hexagon Fitting: size (mm) and power (W) per hexagon, from its datasheet */
export const HEXAGON_SIZES: [number, number][] = [
  [300, 20],
  [450, 30],
  [600, 40],
  [900, 60],
  [1200, 100],
];

/** the size the section opens on (index into DONUT_SIZES): Ø 1800, over a table for eight */
export const DONUT_START = 7;
