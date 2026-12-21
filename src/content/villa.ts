/**
 * Chapter 06: after sunset. One villa from golden hour to night, lit by one
 * product from each outdoor series, switching on in turn.
 *
 * - Specs are copied from the Outdoor catalogue (Oct 2026), pages in `source`.
 * - The scene's choices (which wattage, beam and height of each product, how
 *   many, and the switch-on times) are ours, for the illustration.
 * - The page names only the kind of light (the client's brief, 2026-12-21);
 *   series and product names stay here for the scene and the team's reference.
 */

export type SeriesId = "sera" | "varco" | "orto" | "acuta" | "passo" | "acqua" | "urbe";

export type VillaFixture = {
  id: SeriesId;
  series: string;
  /** what the series is, in the catalogue's words */
  kind: string;
  product: string;
  /** the version the scene shows */
  shown: string;
  qty: number;
  where: string;
  /** minutes after 17:00 when it switches on */
  on: number;
  specs: [string, string][];
  datasheet: { file: string; pages: number; kb: number };
  source: string;
};

/** the evening, in minutes after 17:00 */
export const EVENING = {
  start: 30, // 17:30
  end: 160, // 19:40
  sunset: 80, // 18:20
  /** the arrival plays this stretch once: from just before sunset into full night (19:27) */
  play: [60, 147] as [number, number],
  /** where reduced motion lands: blue hour, everything on */
  still: 124,
};

export const PHASES: { at: number; label: string }[] = [
  { at: 30, label: "Golden hour" },
  { at: 80, label: "Sunset" },
  { at: 100, label: "Blue hour" },
  { at: 135, label: "Night" },
];

export const FIXTURES: VillaFixture[] = [
  {
    id: "sera",
    series: "SERA",
    kind: "Wall lights",
    product: "Solis Wall Lamp",
    shown: "20 W",
    qty: 2,
    where: "Either side of the front door",
    on: 84,
    specs: [
      ["Power", "20 W"],
      ["Beam", "120° × 90°, downward"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP66"],
      ["Size", "Length 295 mm"],
    ],
    datasheet: { file: "solis-wall-lamp", pages: 1, kb: 230 },
    source: "Outdoor p. 7",
  },
  {
    id: "varco",
    series: "VARCO",
    kind: "Up-down wall lights",
    product: "AXWL 6X2",
    shown: "12 W, up and down",
    qty: 4,
    where: "On the wing's piers",
    on: 90,
    specs: [
      ["Power", "12 W"],
      ["Beam", "38°, up and down"],
      ["Throw", "About 10 ft each way"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP65"],
      ["Size", "Ø 80 × 130 mm"],
    ],
    datasheet: { file: "axwl-6x2", pages: 1, kb: 401 },
    source: "Outdoor p. 30",
  },
  {
    id: "orto",
    series: "ORTO",
    kind: "Bollards",
    product: "Altis Bollard",
    shown: "10 W",
    qty: 5,
    where: "Along the garden path",
    on: 96,
    specs: [
      ["Power", "10 W"],
      ["Beam", "120°"],
      ["Height", "Telescopic, 574 – 900 mm (also 424 – 600 mm)"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP65"],
      ["Size", "Ø 90 mm"],
    ],
    datasheet: { file: "altis-bollard", pages: 1, kb: 321 },
    source: "Outdoor p. 41",
  },
  {
    id: "acuta",
    series: "ACUTA",
    kind: "Façade projectors",
    product: "Spectra",
    shown: "7 W, 15°",
    qty: 2,
    where: "Grazing the stone wall",
    on: 102,
    specs: [
      ["Power", "4 · 7 W (compact) · 24 – 100 W (high output)"],
      ["Beam", "5° · 15° · 25° (compact)"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP65"],
      ["Mounting", "Adjustable bracket"],
    ],
    datasheet: { file: "spectra", pages: 3, kb: 482 },
    source: "Outdoor pp. 63–65",
  },
  {
    id: "passo",
    series: "PASSO",
    kind: "In-ground uplights",
    product: "Torque",
    shown: "9 W, 24°",
    qty: 2,
    where: "Under the tree",
    on: 108,
    specs: [
      ["Power", "6 · 9 W"],
      ["Beam", "8° · 15° · 24°"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP67"],
      ["Cut-out", "Ø 55 – 85 mm"],
    ],
    datasheet: { file: "torque", pages: 1, kb: 195 },
    source: "Outdoor p. 89",
  },
  {
    id: "acqua",
    series: "ACQUA",
    kind: "Pool lights",
    product: "AX SP CC",
    shown: "12 W, 3000 K",
    qty: 3,
    where: "In the pool wall",
    on: 114,
    specs: [
      ["Power", "6 · 12 · 18 · 24 W, at 12 V (SMPS driver)"],
      ["Optics", "15° · 30° · 45° · 60° · 120°"],
      ["Colour", "3000 K or RGB"],
      ["Protection", "IP68"],
      ["Size (12 W)", "Ø 114 × 70 mm, cut-out Ø 90 mm"],
    ],
    datasheet: { file: "ax-sp-cc", pages: 3, kb: 1059 },
    source: "Outdoor pp. 98–100",
  },
  {
    id: "urbe",
    series: "URBE",
    kind: "Post lights",
    product: "Terra",
    shown: "30 W, 2 ft + 2 ft",
    qty: 3,
    where: "Along the drive",
    on: 120,
    specs: [
      ["Power", "15 · 30 · 45 · 60 W, by height"],
      ["Height", "1 + 1 · 2 + 2 · 3 + 3 · 4 + 4 ft, diffuser + pole"],
      ["Distribution", "360°, diffused"],
      ["Colour temperature", "3000 K"],
      ["Protection", "IP65"],
    ],
    datasheet: { file: "terra", pages: 1, kb: 204 },
    source: "Outdoor p. 103",
  },
];

/** "18:24" */
export const clock = (min: number) => {
  const m = Math.round(min);
  const h = 17 + Math.floor(m / 60);
  return `${h}:${String(m % 60).padStart(2, "0")}`;
};

export const phaseAt = (min: number) => [...PHASES].reverse().find((p) => min >= p.at)?.label ?? PHASES[0].label;

/** the scheme as enquiry lines: "2 × wall lights, 20 W (either side of the front door)" */
export const schemeLines = () => FIXTURES.map((f) => `${f.qty} × ${f.kind.toLowerCase()}, ${f.shown} (${f.where.toLowerCase()})`);
