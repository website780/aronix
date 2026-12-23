/**
 * Product customisation — the COB downlight configurator. Options as listed
 * by Aronix in the website brief (client-brief/2026-12-21, page 8) and
 * regrouped after its review of 2026-12-22 (page 3). The 3D model is the
 * Pinnacle COB from the indoor catalogue (pp. 49–50).
 */

export type PartId = "trim" | "reflector" | "optic" | "cob" | "heatsink" | "driver";

export type BodyFinish = "black" | "white";
export type ReflectorFinish = "chrome" | "black" | "matte-white" | "matte-black";

export const CUSTOMISER = {
  title: ["Configure your", "COB downlight."],
  product: "COB downlight",
  /** the client's name for the LED: no chip maker is named on the site */
  chip: "Precision COB LED",
};

/** `rest` is dropped where three full names don't fit side by side (narrow phones) */
export const GROUPS = [
  { id: "light", name: "Light", rest: " performance" },
  { id: "design", name: "Design", rest: " & optics" },
  { id: "tech", name: "Technology", rest: "" },
] as const;
export type GroupId = (typeof GROUPS)[number]["id"];

/** wattage slider, 7 W to 24 W, in the catalogue's steps */
export const WATTS = [7, 12, 15, 18, 24];
/** beam angles, each drawn as a circle that grows with it */
export const BEAMS = [5, 15, 24, 38, 55];
export const CCTS = [2700, 3000, 4000, 6500];
/** tunable white: the range the catalogue gives its COB fittings (Indoor 2026, PDF p. 23), in the preview's steps */
export const TUNABLE = { min: 1800, max: 4000, step: 100 };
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

/** how the fitting is controlled; tunable white needs one that can carry a second channel */
export const CONTROLS = [
  { id: "onoff", label: "On/Off", tunable: false },
  { id: "triac", label: "TRIAC", tunable: false },
  { id: "dali", label: "DALI", tunable: true },
  { id: "bluetooth", label: "Bluetooth", tunable: true },
  { id: "zigbee", label: "Zigbee", tunable: true },
] as const;
export type ControlId = (typeof CONTROLS)[number]["id"];
export type White = "fixed" | "tunable";

export type Config = {
  watt: number;
  beam: number;
  /** the fixed white's temperature */
  cct: number;
  cri: number;
  body: BodyFinish;
  reflector: ReflectorFinish;
  lens: (typeof LENSES)[number];
  mounting: (typeof MOUNTINGS)[number];
  control: ControlId;
  white: White;
  /** tunable white: the temperature the model is showing, not part of the specification */
  preview: number;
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
  control: "dali",
  white: "fixed",
  preview: 3000,
};

export const canTune = (id: ControlId) => CONTROLS.find((c) => c.id === id)?.tunable ?? false;
export const TUNABLE_RANGE = `${TUNABLE.min}–${TUNABLE.max}K`;

const label = <T extends { id: string; label: string }>(list: readonly T[], id: string) => list.find((x) => x.id === id)?.label ?? id;

/** DT6 dims a fixed white, DT8 also tunes it; "DALI-compatible" is the client's wording */
function control(c: Config): string {
  if (c.control === "triac") return "TRIAC dimming";
  if (c.control === "dali") return `DALI-compatible (${c.white === "tunable" ? "DT8" : "DT6"})`;
  return label(CONTROLS, c.control);
}

/** the configuration in three short lines, one per group of options */
export function summary(c: Config): string[] {
  return [
    [`${c.watt} W`, `${c.beam}° beam`, c.white === "tunable" ? `Tunable ${TUNABLE_RANGE}` : `${c.cct}K`, `CRI ${c.cri}`].join("\u00a0· "),
    [
      `${label(BODY_FINISHES, c.body)} body`,
      `${label(REFLECTOR_FINISHES, c.reflector).toLowerCase()} reflector`,
      `${c.lens.toLowerCase()} lens`,
      c.mounting.toLowerCase(),
    ].join("\u00a0· "),
    `${CUSTOMISER.chip} · ${control(c)}`,
  ];
}

/** the configuration written out for the enquiry, a line per choice */
export function specification(c: Config): string {
  return [
    `Wattage: ${c.watt} W`,
    `Beam angle: ${c.beam}°`,
    ...(c.white === "tunable"
      ? [`Colour temperature: tunable white, ${TUNABLE_RANGE}`, `Preview temperature: ${c.preview}K`]
      : [`Colour temperature: ${c.cct}K`]),
    `CRI: ${c.cri}`,
    `Finish: ${label(BODY_FINISHES, c.body).toLowerCase()} body, ${label(REFLECTOR_FINISHES, c.reflector).toLowerCase()} reflector`,
    `Lens and mounting: ${c.lens.toLowerCase()}, ${c.mounting.toLowerCase()}`,
    `LED: ${CUSTOMISER.chip}`,
    `Control: ${control(c)}`,
  ].join("\n");
}
