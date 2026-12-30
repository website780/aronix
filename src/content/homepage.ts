/**
 * Copy and data for the homepage's business sections. The guidance lines are
 * the catalogue's own words (Indoor 2026, pp. 3–14 and the product pages;
 * Outdoor p. 2 and the PASSO opener, p. 73), except where a section names the
 * client's own copy document.
 * The application photos are the client's own (brief, 2026-12-21), in
 * public/images/applications at 2560 px with 1280 px copies.
 */

// ---- applications (approved copy: the client's "Website Copywriting", 2026-12-28, pp. 1-5) ---
export type Application = {
  id: string;
  name: string;
  /** the headline, and its last word, which is set in italics */
  quote: string;
  em: string;
  body: string;
  /** the enquiry link, and the title over the lights */
  link: string;
  look: string;
  /** the lights for this space, named as the client names them here (ids: src/content/range.ts) */
  families: { id: string; name: string }[];
  photo: string;
};

export const APPLICATIONS: Application[] = [
  {
    id: "hospitality",
    name: "Hospitality",
    quote: "Atmosphere, by",
    em: "design.",
    body: "A considered balance of light and shadow defines spaces, reveals textures and shapes the guest experience.",
    link: "Project enquiry",
    look: "Lighting collections",
    families: [
      { id: "cob-downlights", name: "COB Downlights" },
      { id: "wall-washers", name: "Wallwashers & Grazers" },
      { id: "magnetic", name: "Magnetic Track Systems" },
      { id: "profiles", name: "Linear Profiles" },
    ],
    photo: "/images/applications/hospitality.webp",
  },
  {
    id: "retail",
    name: "Retail",
    quote: "Every detail,",
    em: "revealed.",
    body: "Precise illumination brings colour, texture and craftsmanship into focus, guiding the eye through the collection.",
    link: "Discuss your project",
    look: "Selected luminaires",
    families: [
      { id: "track", name: "Track Spotlights" },
      { id: "magnetic", name: "Magnetic Track Systems" },
      { id: "cob-downlights", name: "COB Downlights" },
      { id: "laser-linear", name: "Laser Lights" },
    ],
    photo: "/images/applications/retail.webp",
  },
  {
    id: "residential",
    name: "Residential",
    quote: "Light for everyday",
    em: "living.",
    body: "Ambient, accent and task lighting work together to bring depth and comfort to the home.",
    link: "Project enquiry",
    look: "Lighting collections",
    families: [
      { id: "cob-downlights", name: "COB Downlights" },
      { id: "profiles", name: "Linear Profiles" },
      { id: "strip-neon", name: "LED Strips & Flexible Neon" },
      { id: "wall-washers", name: "Wallwashers & Grazers" },
    ],
    photo: "/images/applications/residential.webp",
  },
  {
    id: "workplace",
    name: "Workplace",
    quote: "Designed for",
    em: "focus.",
    body: "Precise optical control delivers even illumination across work surfaces while maintaining visual comfort.",
    link: "Talk to our team",
    look: "Featured luminaires",
    families: [
      { id: "surface-cylinders", name: "Surface-Mounted Luminaires" },
      { id: "profiles", name: "Linear Profiles" },
      { id: "laser-linear", name: "Laser Lights" },
      { id: "cob-downlights", name: "COB Downlights" },
    ],
    photo: "/images/applications/workplace.webp",
  },
  {
    id: "facade",
    name: "Façade & Landscape",
    quote: "Form, defined by",
    em: "light.",
    body: "Precision optics articulate façades, emphasise architectural details and guide movement through outdoor spaces.",
    link: "Project enquiry",
    look: "Lighting collections",
    families: [
      { id: "acuta", name: "Façade Projectors" },
      { id: "varco", name: "Wall Luminaires & Bulkheads" },
      { id: "orto", name: "Bollards & Spike Luminaires" },
      { id: "passo", name: "Footlights & In-\u2060Ground Luminaires" },
    ],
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
 * "DALI-compatible" here; DT6/DT8 and driver details stay with each fitting. Theirs
 * had no figure for Flexible Control: "Tunable White" is lifted from its own sentence.
 */
export const WAYS = [
  { id: "colour", title: "True Colour", figure: "CRI 95+", body: "CRI 90+ and 95+ options on selected Aronix light fixtures." },
  // 5°: ACUTA Spectra and Infinity (Outdoor pp. 59–62); 8°: Noctis (Indoor); 120°: Flow, Rays, Optra, Moon
  { id: "beam", title: "Beam Options", figure: "5°–120°", body: "From 5° façade projectors and 8° spots to 120° wide beams. Elliptical and asymmetric optics available." },
  { id: "control", title: "Flexible Control", figure: "Tunable White", body: "Dimming, tunable white, Zigbee, Bluetooth and DALI-\u2060compatible options." },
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

// ---- contact (the client's "Website footer update", 2026-12-28) -------------------
const place = (map: "andheri" | "dahisar", name: string, address: string, cid: string) => ({
  /** its pin on the About page's map (src/content/maps.ts) */
  map,
  name,
  address,
  /** the Google Maps listing */
  link: `https://www.google.com/maps?cid=${cid}`,
});

export const CONTACT = {
  phones: [
    { label: "+91 91373 08554", href: "tel:+919137308554" },
    { label: "+91 83560 97929", href: "tel:+918356097929" },
  ],
  emails: ["onlinesales@aronix.in", "support@aronix.in", "admin@aronix.in"],
  places: [
    place("andheri", "Aronix Experience Centre", "31-F, Laxmi Industrial Estate, Link Road, Suresh Nagar, Andheri West, Mumbai, Maharashtra 400053", "8390072527706914802"),
    place("dahisar", "Aronix Dahisar", "B-28, Vaishali Industrial Estate, Mhatre Wadi Rd, Dahisar West, Mumbai, Maharashtra 400068", "16789548750576534082"),
  ],
} as const;

export type SocialId = "instagram" | "facebook" | "threads" | "x" | "linkedin" | "youtube" | "pinterest";
export const SOCIALS: { id: SocialId; name: string; href: string }[] = [
  { id: "instagram", name: "Instagram", href: "https://www.instagram.com/aronixlighting/" },
  { id: "facebook", name: "Facebook", href: "https://www.facebook.com/aronixledproducts" },
  { id: "threads", name: "Threads", href: "https://www.threads.com/@aronixlighting" },
  { id: "x", name: "X (Twitter)", href: "https://x.com/AronixLED" },
  { id: "linkedin", name: "LinkedIn", href: "https://www.linkedin.com/company/aronix-led-products/" },
  { id: "youtube", name: "YouTube", href: "https://www.youtube.com/@Aronixledproducts" },
  { id: "pinterest", name: "Pinterest", href: "https://in.pinterest.com/aronixledproducts/" },
];

/** Landscape is the printed Outdoor catalogue, Architecture the Indoor one (both Oct 2026) */
export const CATALOGUES = [
  { id: "outdoor", name: "Landscape", pages: 114, cover: "/images/catalogue/outdoor-cover.webp" },
  { id: "indoor", name: "Architecture", pages: 193, cover: "/images/catalogue/indoor-cover.webp" },
] as const;

export const PROJECT_TYPES = ["Hospitality", "Retail", "Residential", "Workplace", "Façade & Landscape", "Other"] as const;
