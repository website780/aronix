/**
 * Chapter 02 — Anatomy. Single source for the copy, the part list and the
 * finishes. Specs are from the Oct 2026 indoor catalogue (Pinnacle COB,
 * Hotel series, pp. 49–50).
 */

export type PartId = "trim" | "reflector" | "optic" | "cob" | "heatsink" | "driver";

export type Part = {
  id: PartId;
  n: string;
  name: string;
  body: string;
  specs: [string, string][];
};

export const PRODUCT = {
  name: "Pinnacle COB",
  series: "Hotel series",
  line: "12W · 75 mm cut-out · 96 mm deep",
  /** the size shown, as three figures under the finishes */
  facts: [
    ["Power", "12 W"],
    ["Cut-out", "Ø 75 mm"],
    ["Depth", "96 mm"],
  ] as [string, string][],
  /** catalogue id, for the datasheet link */
  id: "pinnacle-cob",
};

export const PARTS: Part[] = [
  {
    id: "trim",
    n: "01",
    name: "Trim",
    body: "The only part you see. It sits in a 75 mm cut-out and opens from the front, so the optic can be serviced from below.",
    specs: [
      ["Cut-out", "55 · 75 · 95 mm"],
      ["Body", "Black · White"],
      ["Front", "Openable · Adjustable"],
    ],
  },
  {
    id: "reflector",
    n: "02",
    name: "Reflector",
    body: "A deep metal reflector sets the source far back in the fitting. From across the room you see the light on the wall, not the point that makes it.",
    specs: [
      ["Finish", "Shiny black · White · Chrome"],
      ["Glare", "UGR < 19"],
      ["Option", "Honeycomb louver"],
    ],
  },
  {
    id: "optic",
    n: "03",
    name: "Optic",
    body: "A precision lens sets the beam, from a tight accent on a single artwork to a soft wash across a wall.",
    specs: [
      ["Beam", "15° · 24° · 38° · 55°"],
      ["Option", "Elliptical lens"],
    ],
  },
  {
    id: "cob",
    n: "04",
    name: "COB light engine",
    body: "One dense point of light, colour-true enough for skin, stone, timber and fabric.",
    specs: [
      ["Colour", "True colour · CRI 90+ / 95+"],
      ["Power", "7 · 12 · 15 · 18 · 24 W"],
      ["CCT", "Fixed or tunable"],
    ],
  },
  {
    id: "heatsink",
    n: "05",
    name: "Heatsink",
    body: "Radial fins pull heat away from the chip, so colour and output stay steady year after year.",
    specs: [
      ["Cooling", "Passive · silent"],
      ["Depth", "78 · 96 · 110 mm"],
    ],
  },
  {
    id: "driver",
    n: "06",
    name: "Driver",
    body: "Dims the light and tunes its colour over the same control line, so every fitting in a scene moves together.",
    specs: [
      ["Control", "DALI DT6 · DT8"],
      ["Works with", "Aronix Smart Control"],
    ],
  },
];

export type BodyFinish = "black" | "white";
export type ReflectorFinish = "black" | "white" | "chrome";

export const BODY_FINISHES: { id: BodyFinish; label: string; swatch: string }[] = [
  { id: "black", label: "Black", swatch: "#161514" },
  { id: "white", label: "White", swatch: "#ecebe7" },
];

export const REFLECTOR_FINISHES: { id: ReflectorFinish; label: string; swatch: string }[] = [
  { id: "chrome", label: "Chrome", swatch: "linear-gradient(135deg,#f4f4f4,#8d8f92 45%,#eceded 60%,#6f7174)" },
  { id: "black", label: "Shiny black", swatch: "linear-gradient(135deg,#3a3a3c,#0b0b0c 50%,#2a2a2c)" },
  { id: "white", label: "White", swatch: "#f3f1ec" },
];
