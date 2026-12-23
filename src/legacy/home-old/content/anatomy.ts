/**
 * Product customisation — the COB downlight configurator. Options as listed
 * by Aronix in the website brief (client-brief/2026-12-21, page 8). The 3D
 * model is the Pinnacle COB from the indoor catalogue.
 */

export type PartId = "trim" | "reflector" | "optic" | "cob" | "heatsink" | "driver";

export type BodyFinish = "black" | "white";
export type ReflectorFinish = "chrome" | "black" | "matte-white" | "matte-black";

export const CUSTOMISER = {
  title: ["Customised to", "your vision."],
  lede: "From wattage to the finest optical detail, configure your COB downlight to suit your project.",
  product: "COB downlight",
  chip: "Bridgelux",
};

export const GROUPS = [
  { id: "light", n: "01", name: "Light performance" },
  { id: "design", n: "02", name: "Design & optics" },
  { id: "tech", n: "03", name: "Technology" },
] as const;
export type GroupId = (typeof GROUPS)[number]["id"];

/** wattage slider, 7 W to 24 W, in the catalogue's steps */
export const WATTS = [7, 12, 15, 18, 24];
/** beam angle slider, 5° to 55°, each with a preview */
export const BEAMS = [5, 15, 24, 38, 55];
export const CCTS = [2700, 3000, 4000, 6500];
export const CRIS = [80, 90, 95];

export const BODY_FINISHES: { id: BodyFinish; label: string; swatch: string }[] = [
  { id: "black", label: "Black", swatch: "#161514" },
  { id: "white", label: "White", swatch: "#f1f0ec" },
];

export const REFLECTOR_FINISHES: { id: ReflectorFinish; label: string; swatch: string }[] = [
  { id: "chrome", label: "Chrome", swatch: "radial-gradient(circle at 34% 30%, #ffffff 0 12%, #c9cbce 30%, #6d7074 62%, #e9eaeb 86%)" },
  { id: "black", label: "Shiny black", swatch: "radial-gradient(circle at 34% 30%, #9a9a9c 0 8%, #2a2a2c 30%, #050505 70%, #3a3a3c 92%)" },
  { id: "matte-white", label: "Matte white", swatch: "radial-gradient(circle at 36% 32%, #ffffff 0 20%, #e7e5e0 55%, #c9c6c0)" },
  { id: "matte-black", label: "Matte black", swatch: "radial-gradient(circle at 36% 32%, #4a4a4a 0 14%, #222 50%, #111)" },
];

export const LENSES = ["Softening", "Penetration", "Elliptical"] as const;
export const MOUNTINGS = ["Trim", "Trimless"] as const;

export const DRIVERS = [
  "On/Off",
  "TRIAC Dimmable",
  "DALI Dimmable (DT6)",
  "Bluetooth",
  "Zigbee",
  "CCT Tunable – Bluetooth",
  "CCT Tunable – Zigbee",
  "CCT Tunable – DALI Compatible (DT8)",
] as const;

export type Config = {
  watt: number;
  beam: number;
  cct: number;
  cri: number;
  body: BodyFinish;
  reflector: ReflectorFinish;
  lens: (typeof LENSES)[number];
  mounting: (typeof MOUNTINGS)[number];
  driver: (typeof DRIVERS)[number];
};

export const DEFAULT_CONFIG: Config = {
  watt: 12,
  beam: 24,
  cct: 3000,
  cri: 90,
  body: "white",
  reflector: "chrome",
  lens: "Softening",
  mounting: "Trim",
  driver: "DALI Dimmable (DT6)",
};

/** the configuration in one line, for the summary and the enquiry */
export function describe(c: Config): string {
  const body = BODY_FINISHES.find((f) => f.id === c.body)?.label ?? c.body;
  const refl = REFLECTOR_FINISHES.find((f) => f.id === c.reflector)?.label ?? c.reflector;
  return [
    `${c.watt} W`,
    `${c.beam}° beam`,
    `${c.cct}K`,
    `CRI ${c.cri}`,
    `${body} body`,
    `${refl.toLowerCase()} reflector`,
    `${c.lens.toLowerCase()} lens`,
    c.mounting.toLowerCase(),
    `${CUSTOMISER.chip} COB`,
    c.driver,
  ].join(" · ");
}
