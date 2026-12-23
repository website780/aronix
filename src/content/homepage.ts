/**
 * Copy and data for the homepage's business sections. The guidance lines are
 * the catalogue's own words (Indoor 2026, pp. 3–14 and the product pages;
 * Outdoor p. 2 and the PASSO opener, p. 73); contact details are from the
 * catalogues' back page.
 * The application photos are the client's own (brief, 2026-12-21), in
 * public/images/applications at 2560 px with 1280 px copies.
 */

// ---- applications -----------------------------------------------------------
export type Application = {
  id: string;
  name: string;
  quote: string;
  body: string;
  /** range ids (src/content/range.ts) we would specify first */
  families: string[];
  photo: string;
};

export const APPLICATIONS: Application[] = [
  {
    id: "hospitality",
    name: "Hospitality",
    quote: "Hospitality sells memory.",
    body: "Warm vertical light, low glare and intimate scenes that invite conversation and slower time.",
    families: ["cob-downlights", "wall-washers", "magnetic", "profiles"],
    photo: "/images/applications/hospitality.webp",
  },
  {
    id: "retail",
    name: "Retail",
    quote: "Retail sells clarity.",
    body: "A crisp hierarchy: product first, circulation second, without adding fixtures.",
    families: ["track", "magnetic", "cob-downlights", "laser-linear"],
    photo: "/images/applications/retail.webp",
  },
  {
    id: "residential",
    name: "Residential",
    quote: "Home is not a showroom. It is a rhythm.",
    body: "Ambient for softness, task for the kitchen and study, accent for art and texture.",
    families: ["cob-downlights", "profiles", "strip-neon", "wall-washers"],
    photo: "/images/applications/residential.webp",
  },
  {
    id: "workplace",
    name: "Workplace",
    quote: "Glare is not brightness. It's discomfort.",
    body: "Neutral whites at 4000 K and up, with deep-recess optics that keep long hours comfortable.",
    families: ["surface-cylinders", "profiles", "laser-linear", "cob-downlights"],
    photo: "/images/applications/workplace.webp",
  },
  {
    id: "facade",
    name: "Façade and landscape",
    quote: "The path appears. The source disappears.",
    body: "Luminaires that enhance architecture and guide movement, in warm 3000 K and up to IP68.",
    families: ["acuta", "varco", "orto", "passo", "acqua", "urbe"],
    photo: "/images/applications/facade.webp",
  },
];

// ---- the specifier's guide ----------------------------------------------------
export type GuideTopic = { id: "kelvin" | "cri" | "glare" | "beam" | "layers"; title: string; body: string; pages: string };

export const GUIDE: GuideTopic[] = [
  {
    id: "kelvin",
    title: "Kelvin is emotion.",
    body: "2200–2700 K for lounges and fine dining, 3000 K for premium retail and art walls, 4000 K and up for kitchens and workspaces. Use one white per space; vary intensity and beam instead.",
    pages: "p. 8",
  },
  {
    id: "cri",
    title: "Colour you can trust.",
    body: "High CRI keeps stone, wood, fabric and skin true. Pair it with tight binning so the whole ceiling reads as one light.",
    pages: "pp. 7, 9",
  },
  {
    id: "glare",
    title: "Glare is not brightness.",
    body: "Deep-recess optics, black anti-glare cones and precise cut-offs keep the source out of sight lines. A bright room can still be calm.",
    pages: "p. 10",
  },
  {
    id: "beam",
    title: "Beam is the brushstroke.",
    body: "Narrow for drama and texture, medium for balanced accent, wide for soft ambience. Wall-washing lifts vertical brightness with less power.",
    pages: "p. 11",
  },
  {
    id: "layers",
    title: "Three layers, every project.",
    body: "Ambient for comfort, accent for meaning, task for clarity. Fewer fixtures, placed better.",
    pages: "pp. 5–6",
  },
];

// ---- why Aronix ----------------------------------------------------------------
// \u2060 (word joiner) after a hyphen keeps the word from splitting at the line's end
export const PROMISES = [
  { id: "optics", title: "Optical discipline", body: "Precise beams and controlled cut-\u2060off, so light lands where it is meant to and nowhere else." },
  { id: "comfort", title: "Visual comfort", body: "Minimal glare and calm ceilings: housings that recede and let materials, art and architecture lead." },
  { id: "stability", title: "Long-term stability", body: "Reliable drivers, consistent colour and durable finishes, so the project looks the same in year five." },
] as const;

/**
 * The feature cards, in the client's words (brief, 2026-12-22, p. 5). They ask for
 * "DALI-compatible" here; DT6/DT8 and driver details stay with each fitting.
 */
export const WAYS = [
  { id: "colour", title: "True Colour", figure: "CRI 95+", body: "CRI 90+ and 95+ options on selected Aronix light fixtures." },
  // 5°: ACUTA Spectra and Infinity (Outdoor pp. 59–62); 8°: Noctis (Indoor); 120°: Flow, Rays, Optra, Moon
  { id: "beam", title: "Beam Options", figure: "5°–120°", body: "From 5° façade projectors and 8° spots to 120° wide beams. Elliptical and asymmetric optics available." },
  { id: "control", title: "Flexible Control", body: "Dimming, tunable white, Zigbee, Bluetooth and DALI-\u2060compatible options." },
  { id: "custom", title: "Customised Profiles", figure: "Made to Size", body: "Custom aluminium profiles for recessed or suspended installation." },
] as const;

// ---- projects (shown only once real ones exist) --------------------------------
export type Project = {
  id: string;
  name: string;
  city: string;
  type: string;
  year: number;
  photo: string;
  /** range ids or product names used on the project */
  products: string[];
};

/** Empty until the client sends real projects; the section renders nothing without them. */
export const PROJECTS: Project[] = [];

// ---- contact (address and map listing: the client's brief, 2026-12-22, p. 6) ------
export const CONTACT = {
  phone: "+91 91676 98274",
  phoneHref: "tel:+919167698274",
  email: "aronixled@gmail.com",
  centre: {
    name: "Aronix Experience Centre",
    address: ["31-F, Laxmi Industrial Estate, Link Road", "Lower Oshiwara, Andheri West, Mumbai 400053"],
    map: "https://www.google.com/maps/search/?api=1&query=Aronix%20LED%20Products%20Experience%20Center&query_place_id=ChIJH7F5ZQ635zsR8v-77YKGb3Q",
  },
} as const;

/** Architecture is the printed Indoor catalogue, Landscape the Outdoor one (both Oct 2026) */
export const CATALOGUES = [
  { id: "indoor", name: "Architecture", pages: 193, cover: "/images/catalogue/indoor-cover.webp" },
  { id: "outdoor", name: "Landscape", pages: 114, cover: "/images/catalogue/outdoor-cover.webp" },
] as const;

export const PROJECT_TYPES = ["Hospitality", "Retail", "Residential", "Workplace", "Façade and landscape", "Other"] as const;
