/**
 * Chapter 04: the product finder. Eighteen families from the Oct 2026
 * catalogues (Indoor, Sept/Oct 2026 · Outdoor, Oct 2026).
 *
 * - Specs are copied from the catalogue pages listed in `source`.
 * - `applications` are our editorial suggestion (the catalogue doesn't tag
 *   them); the client should confirm them.
 * - UGR values print as "UGR >N" in the catalogue; like the hero we show
 *   "< N", assuming a typo. Not yet confirmed by the client.
 * - Images are the renders embedded in the catalogue PDFs; the datasheets are
 *   the same pages split out (public/datasheets). Both are placeholders for
 *   the client's own product photography and datasheets.
 */

export type Mounting = "recessed" | "surface" | "track" | "linear" | "decorative" | "outdoor";
export type Application = "hospitality" | "residential" | "retail" | "workplace" | "landscape";

export const MOUNTINGS: { id: Mounting; label: string; hint: string }[] = [
  { id: "recessed", label: "Recessed", hint: "Set into the ceiling, trimmed or trimless" },
  { id: "surface", label: "Surface", hint: "Fixed on the ceiling, no cut-out" },
  { id: "track", label: "Track", hint: "Track spots and the 48 V magnetic range" },
  { id: "linear", label: "Linear", hint: "Profiles, grazers and neon" },
  { id: "decorative", label: "Decorative", hint: "Suspended rings and shapes" },
  { id: "outdoor", label: "Outdoor", hint: "Façade, garden and path" },
];

export const APPLICATIONS: { id: Application; label: string }[] = [
  { id: "hospitality", label: "Hospitality" },
  { id: "residential", label: "Residential" },
  { id: "retail", label: "Retail" },
  { id: "workplace", label: "Workplace" },
  { id: "landscape", label: "Façade & landscape" },
];

/** Project enquiries: the customer-care address printed on the catalogue back page. Confirm before launch. */
export const ENQUIRY_EMAIL = "aronixled@gmail.com";

export type Product = {
  id: string;
  name: string;
  family: string;
  mounting: Mounting;
  applications: Application[];
  /** intrinsic size of the render in /images/products */
  img: { w: number; h: number };
  /** share of the card stage the render may fill (width, height); tuned per product */
  fit?: [number, number];
  isNew?: boolean;
  /** three facts for the card */
  keys: [string, string, string];
  specs: [string, string][];
  source: { catalogue: "Indoor" | "Outdoor"; pages: string };
  datasheet: { pages: number; kb: number };
};

export const PRODUCTS: Product[] = [
  // ---- recessed --------------------------------------------------------------
  {
    id: "pinnacle-cob",
    name: "Pinnacle COB",
    family: "COB series · Hotel",
    mounting: "recessed",
    applications: ["hospitality", "residential", "retail"],
    img: { w: 191, h: 222 },
    keys: ["7–24 W", "15°–55°", "CRI 90+"],
    specs: [
      ["Power", "7 · 12 · 15 · 18 · 24 W"],
      ["Beam", "15° · 24° · 38° · 55°"],
      ["Colour rendering", "CRI 90+ / 95+"],
      ["Colour temperature", "Fixed, or tunable 1800–4000 K"],
      ["Control", "DALI DT6 / DT8"],
      ["Glare", "UGR < 19"],
      ["Cut-out", "Ø 55 · 75 · 95 mm"],
      ["Finish", "Body black / white · reflector shiny black, white, chrome"],
      ["Options", "Adjustable · elliptical lens · honeycomb louver · front openable"],
    ],
    source: { catalogue: "Indoor", pages: "49–50" },
    datasheet: { pages: 2, kb: 210 },
  },
  {
    id: "zenium-trimless",
    name: "Zenium Trimless",
    family: "COB series · Premium",
    mounting: "recessed",
    applications: ["hospitality", "residential"],
    img: { w: 277, h: 248 },
    keys: ["12–16 W", "38° · 55°", "UGR < 14"],
    specs: [
      ["Power", "12 · 16 W (also 7 W, trimmed)"],
      ["Beam", "38° · 55°"],
      ["Colour rendering", "CRI 90+ / 95+"],
      ["Colour temperature", "Fixed, or tunable 1800–4000 K"],
      ["Control", "DALI DT6 / DT8"],
      ["Glare", "UGR < 14"],
      ["Cut-out", "Ø 64 · 69 mm, plastered in"],
      ["Finish", "Body black / white · metal reflector, shiny black or chrome"],
      ["Options", "Front openable"],
    ],
    source: { catalogue: "Indoor", pages: "27–29" },
    datasheet: { pages: 3, kb: 248 },
  },
  {
    id: "deep-dark",
    name: "Deep Dark",
    family: "COB series · Premium",
    mounting: "recessed",
    applications: ["workplace", "hospitality"],
    img: { w: 221, h: 303 },
    keys: ["12–16 W", "36°", "UGR 11"],
    specs: [
      ["Power", "12 · 16 W"],
      ["Beam", "36°"],
      ["Colour rendering", "CRI 90+ / 95+"],
      ["Colour temperature", "Fixed, or tunable 1800–4000 K"],
      ["Control", "DALI DT6 / DT8"],
      ["Glare", "UGR 11"],
      ["Cut-out", "Ø 61 · 73 mm"],
      ["Finish", "Body black / white · shiny black reflector"],
    ],
    source: { catalogue: "Indoor", pages: "37" },
    datasheet: { pages: 1, kb: 110 },
  },
  {
    id: "magic-pro",
    name: "Magic Pro",
    family: "COB series · Premium",
    mounting: "recessed",
    applications: ["residential", "retail"],
    img: { w: 224, h: 167 },
    fit: [0.7, 0.5],
    keys: ["6 W", "24°–60°", "Ø 40 mm cut-out"],
    specs: [
      ["Power", "6 W"],
      ["Beam", "24° · 36° · 60°"],
      ["Versions", "Concealed · trimless · movable"],
      ["Colour rendering", "CRI 90+ / 95+"],
      ["Control", "DALI DT6 / DT8"],
      ["Glare", "UGR < 16"],
      ["Cut-out", "Ø 40 – 53 mm"],
      ["Finish", "Body black / white · reflector shiny black, black, white"],
    ],
    source: { catalogue: "Indoor", pages: "62–63" },
    datasheet: { pages: 2, kb: 249 },
  },
  {
    id: "nox-laser-trimless",
    name: "Nox Laser Trimless",
    family: "Lasers",
    mounting: "recessed",
    applications: ["retail", "hospitality", "workplace"],
    img: { w: 472, h: 423 },
    fit: [0.72, 0.6],
    keys: ["6–20 W", "36°", "Trimless slot"],
    specs: [
      ["Power", "6 · 12 · 20 W"],
      ["Beam", "36°"],
      ["Colour temperature", "Fixed or tunable"],
      ["Control", "DALI DT6 / DT8"],
      ["Protection", "IP20"],
      ["Cut-out", "70 × 31 · 108 × 29 · 210 × 30 mm"],
      ["Finish", "Body black / white"],
    ],
    source: { catalogue: "Indoor", pages: "79–80" },
    datasheet: { pages: 2, kb: 155 },
  },

  // ---- surface ---------------------------------------------------------------
  {
    id: "luster-surface",
    name: "Luster Surface",
    family: "Surface downlights",
    mounting: "surface",
    applications: ["residential", "hospitality", "retail"],
    img: { w: 206, h: 280 },
    keys: ["7–18 W", "36° · 55°", "Hanging kit"],
    specs: [
      ["Power", "7 · 12 · 18 W"],
      ["Beam", "36° · 55°"],
      ["Size", "Ø 54 · 74 · 94 mm"],
      ["Protection", "IP20"],
      ["Finish", "Body black / white · reflector black, white, gold"],
      ["Options", "Honeycomb louver · hanging kit"],
    ],
    source: { catalogue: "Indoor", pages: "95" },
    datasheet: { pages: 1, kb: 107 },
  },
  {
    id: "pro-cylinder",
    name: "Pro Cylinder",
    family: "Surface downlights",
    mounting: "surface",
    applications: ["retail", "residential"],
    img: { w: 214, h: 310 },
    keys: ["7–18 W", "24°–60°", "Ø 50 mm"],
    specs: [
      ["Power", "7 · 12 · 18 W"],
      ["Beam", "24° · 36° · 60°"],
      ["Size", "Ø 50 – 60 mm · height 105 – 150 mm"],
      ["Protection", "IP20"],
      ["Finish", "Body black / white"],
      ["Options", "Hanging kit"],
    ],
    source: { catalogue: "Indoor", pages: "98" },
    datasheet: { pages: 1, kb: 77 },
  },

  // ---- track -----------------------------------------------------------------
  {
    id: "axtla-track",
    name: "AXTLA Track Light",
    family: "Track lights",
    mounting: "track",
    applications: ["retail"],
    img: { w: 151, h: 232 },
    keys: ["20–30 W", "36°", "DALI"],
    specs: [
      ["Power", "20 · 30 W"],
      ["Beam", "36°"],
      ["Colour temperature", "Fixed or tunable"],
      ["Control", "DALI DT6 / DT8"],
      ["Protection", "IP20"],
      ["System", "1 m and 2 m track · I and + jointers"],
      ["Finish", "Body black / white"],
    ],
    source: { catalogue: "Indoor", pages: "126" },
    datasheet: { pages: 1, kb: 103 },
  },
  {
    id: "magnetic-48v-25",
    name: "Magnetic 48 V · 25 mm",
    family: "Magnetic range",
    mounting: "track",
    applications: ["retail", "workplace", "residential"],
    img: { w: 128, h: 177 },
    keys: ["48 V", "25 mm track", "4 module types"],
    specs: [
      ["Modules", "Spots 7–18 W · lasers 6–18 W · linear 15–45 W · wallwashers 6–12 W"],
      ["Track", "48 V, 25 mm · surface or concealed · 1, 2 and 3 m"],
      ["Colour rendering", "CRI 80+ / 90+"],
      ["Control", "Single colour · CCT tunable over Bluetooth · DALI DT6 / DT8"],
      ["Options", "ARC curved track · L and two-way jointers · 100 / 200 W supplies"],
    ],
    source: { catalogue: "Indoor", pages: "133–138" },
    datasheet: { pages: 6, kb: 517 },
  },

  // ---- linear ----------------------------------------------------------------
  {
    id: "customised-profile",
    name: "Customised Profile",
    family: "Customised profile light",
    mounting: "linear",
    applications: ["workplace", "hospitality", "residential"],
    img: { w: 651, h: 500 },
    fit: [0.86, 0.7],
    keys: ["Made to size", "35 × 75 mm", "Tunable"],
    specs: [
      ["Profile", "Aluminium, 35 × 75 or 50 × 75 mm"],
      ["Formats", "Suspended rectangle, square or curve · recessed curve, 50 × 35 mm"],
      ["Diffuser", "Imported · prismatic (glareless) · German high-efficiency"],
      ["Colour temperature", "Fixed or tunable"],
      ["Length", "Made to size"],
    ],
    source: { catalogue: "Indoor", pages: "187–189" },
    datasheet: { pages: 3, kb: 948 },
  },
  {
    id: "curtain-grazer",
    name: "Curtain Grazer",
    family: "LED strip · Flexible",
    mounting: "linear",
    applications: ["hospitality", "residential"],
    img: { w: 372, h: 217 },
    fit: [0.8, 0.6],
    keys: ["24 V", "IP65", "Cut at every LED"],
    specs: [
      ["Voltage", "24 V"],
      ["LEDs", "42 per metre · cut at every LED"],
      ["Protection", "IP65"],
      ["Mounting", "Flexible, with bracket and mounting cap"],
      ["Use", "Curtains, drapes and textured walls"],
    ],
    source: { catalogue: "Indoor", pages: "168–169" },
    datasheet: { pages: 2, kb: 558 },
  },
  {
    id: "neon-flex",
    name: "Neon Flex",
    family: "Neon light",
    mounting: "linear",
    applications: ["retail", "hospitality", "landscape"],
    img: { w: 481, h: 419 },
    fit: [0.72, 0.62],
    keys: ["10 W/m", "IP68 option", "Cut every 50 mm"],
    specs: [
      ["Power", "10 W/m · 24 V · 120 LEDs/m"],
      ["Colour temperature", "3000 K"],
      ["Sizes", "6 × 12 · 10 × 10 · 12 × 12 · 16 × 16 · 20 × 20 mm"],
      ["Protection", "IP65 · IP68 fully potted"],
      ["Cutting", "Every 50 mm"],
    ],
    source: { catalogue: "Indoor", pages: "170–171" },
    datasheet: { pages: 2, kb: 565 },
  },

  // ---- decorative ------------------------------------------------------------
  {
    id: "donut-fitting",
    name: "Donut Fitting",
    family: "Customised profile light",
    mounting: "decorative",
    applications: ["workplace", "hospitality"],
    img: { w: 709, h: 311 },
    fit: [0.86, 0.6],
    keys: ["Ø 300–2400 mm", "20–200 W", "Suspended"],
    specs: [
      ["Diameter", "300 · 450 · 600 · 750 · 900 · 1200 · 1500 · 1800 · 2000 · 2100 · 2400 mm"],
      ["Power", "20 W (Ø 300) to 200 W (Ø 2400)"],
      ["Mounting", "Suspended ring"],
    ],
    source: { catalogue: "Indoor", pages: "183" },
    datasheet: { pages: 1, kb: 292 },
  },
  {
    id: "hexagon-fitting",
    name: "Hexagon Fitting",
    family: "Customised profile light",
    mounting: "decorative",
    applications: ["workplace", "retail"],
    img: { w: 521, h: 250 },
    fit: [0.82, 0.56],
    keys: ["300–1200 mm", "20–100 W", "Clusters"],
    specs: [
      ["Size", "300 · 450 · 600 · 900 · 1200 mm"],
      ["Power", "20 · 30 · 40 · 60 · 100 W"],
      ["Formats", "Solid panel, or open frame made to arm length"],
      ["Layout", "Combine into honeycomb clusters"],
    ],
    source: { catalogue: "Indoor", pages: "185–186" },
    datasheet: { pages: 2, kb: 390 },
  },

  // ---- outdoor ---------------------------------------------------------------
  {
    id: "solis-wall-lamp",
    name: "Solis Wall Lamp",
    family: "Wall lights",
    mounting: "outdoor",
    applications: ["landscape", "hospitality"],
    img: { w: 541, h: 207 },
    fit: [0.82, 0.5],
    isNew: true,
    keys: ["20 W", "IP66", "3000 K"],
    specs: [
      ["Power", "20 W"],
      ["Beam", "120° × 90°, downward"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP66"],
      ["Size", "Length 295 mm"],
      ["Use", "Walls, pathways and façades"],
    ],
    source: { catalogue: "Outdoor", pages: "7" },
    datasheet: { pages: 1, kb: 230 },
  },
  {
    id: "altis-bollard",
    name: "Altis Bollard",
    family: "Bollards",
    mounting: "outdoor",
    applications: ["landscape", "hospitality", "residential"],
    img: { w: 55, h: 393 },
    fit: [0.5, 0.82],
    isNew: true,
    keys: ["10 W", "Telescopic", "IP65"],
    specs: [
      ["Power", "10 W"],
      ["Beam", "120°"],
      ["Height", "Telescopic, 574 – 900 mm (also 424 – 600 mm)"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP65"],
      ["Size", "Ø 90 mm"],
    ],
    source: { catalogue: "Outdoor", pages: "41" },
    datasheet: { pages: 1, kb: 321 },
  },
  {
    id: "spectra",
    name: "Spectra",
    family: "Façade projectors",
    mounting: "outdoor",
    applications: ["landscape"],
    img: { w: 207, h: 219 },
    isNew: true,
    keys: ["5°–60°", "IP65", "3000 K"],
    specs: [
      ["Power", "4 · 7 W (compact) · high-output versions"],
      ["Beam", "5° · 15° · 25° (compact) · up to 60° (high output)"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP65"],
      ["Mounting", "Adjustable bracket"],
      ["Use", "Façades, columns and architectural features"],
    ],
    source: { catalogue: "Outdoor", pages: "63–65" },
    datasheet: { pages: 3, kb: 482 },
  },
  {
    id: "torque",
    name: "Torque",
    family: "In-ground uplights",
    mounting: "outdoor",
    applications: ["landscape"],
    img: { w: 158, h: 230 },
    keys: ["6–9 W", "8°–24°", "IP67"],
    specs: [
      ["Power", "6 · 9 W"],
      ["Beam", "8° · 15° · 24°"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP67"],
      ["Cut-out", "Ø 55 – 85 mm"],
      ["Use", "Uplighting façades, textures and trees"],
    ],
    source: { catalogue: "Outdoor", pages: "89" },
    datasheet: { pages: 1, kb: 195 },
  },
];

export const productImage = (id: string) => `/home-old/images/products/${id}.webp`;
export const productDatasheet = (id: string) => `/datasheets/${id}.pdf`;

/**
 * Which range family (content/range.ts) each luminaire belongs to, so the
 * range tiles can filter the index. Outdoor series take their catalogue name.
 */
const GROUP: Record<string, string> = {
  "pinnacle-cob": "cob-downlights",
  "zenium-trimless": "cob-downlights",
  "deep-dark": "cob-downlights",
  "magic-pro": "cob-downlights",
  "nox-laser-trimless": "laser-linear",
  "curtain-grazer": "wall-washers",
  "luster-surface": "surface-cylinders",
  "pro-cylinder": "surface-cylinders",
  "axtla-track": "track",
  "magnetic-48v-25": "magnetic",
  "neon-flex": "strip-neon",
  "customised-profile": "profiles",
  "donut-fitting": "profiles",
  "hexagon-fitting": "profiles",
  "solis-wall-lamp": "sera",
  "altis-bollard": "orto",
  spectra: "acuta",
  torque: "passo",
};
export const groupOf = (p: Product) => GROUP[p.id] ?? "";
