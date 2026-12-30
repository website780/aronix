import type { CatId } from "@/lib/enquire";

/** One product's own page (/products/…): the facts are the catalogue's, the photos stand in until the client's arrive. */
export type ProductPage = {
  /** the page's anchor; the title is also what the enquiry popup is told */
  id: string;
  title: string;
  line: string;
  hero: { src: string; at: string };
  intro: string[];
  /** choosing a finish shows that picture */
  finishes: { id: string; name: string; chip: string; img: { src: string; w: number; h: number } }[];
  specs: [label: string, value: string][];
  photos: { src: string; w: number; h: number; alt: string }[];
  models: { title: string; head: string[]; rows: string[][] };
  cat: CatId;
  related: { title: string; href: string; link: string; items: { name: string; kind: string; img: { src: string; w: number; h: number } }[] };
};

/**
 * Chrono, the sample page (2026-12-30), after the product page the client liked.
 * Indoor catalogue p. 31. Left out as everywhere on the site: the cut-out sizes.
 * The catalogue prints "UGR >19"; shown as "< 19" like the rest of the range,
 * until the client confirms the sign.
 */
export const CHRONO: ProductPage = {
  id: "chrono",
  title: "Chrono",
  line: "A small recessed downlight in brass or champagne.",
  hero: { src: "/images/stock/chrono-hero.webp", at: "30% 50%" },
  intro: [
    "Chrono is a round downlight that sits inside the ceiling. The ring and the cup behind it share one brushed finish, so the metal is what you see from the room.",
    "Choose brass or champagne, a medium or a wide beam, and one of two sizes.",
  ],
  finishes: [
    { id: "brass", name: "Brass", chip: "linear-gradient(135deg, #d9cb82, #a3913f)", img: { src: "/images/chrono/brass.webp", w: 638, h: 734 } },
    { id: "champagne", name: "Champagne", chip: "linear-gradient(135deg, #d9bfa2, #a78868)", img: { src: "/images/chrono/champagne.webp", w: 781, h: 899 } },
  ],
  specs: [
    ["Fitting", "Recessed, round"],
    ["Body", "Brass or champagne"],
    ["Beam", "38° · 55°"],
    ["Colour rendering", "CRI 90+ / 95+"],
    ["Colour temperature", "Tunable"],
    ["Control", "DALI DT6 / DT8"],
    ["Glare", "UGR < 19"],
    ["Power", "7 · 10 · 12 · 15 W"],
  ],
  photos: [
    { src: "/images/applications/residential.webp", w: 2560, h: 1396, alt: "A living room at night with small lights in the ceiling and a painting lit above the sofa" },
    { src: "/images/stock/chrono-glow.webp", w: 1200, h: 1579, alt: "A round recessed downlight glowing in a dark ceiling" },
    { src: "/images/pages/cob-downlights.webp", w: 820, h: 654, alt: "A lounge above the city with recessed downlights across the ceiling" },
    { src: "/images/chrono/lounge.webp", w: 1241, h: 1756, alt: "A curtained living room in low, warm light" },
    { src: "/images/applications/hospitality.webp", w: 2560, h: 1323, alt: "Restaurant tables, each in its own pool of light" },
  ],
  models: {
    title: "Four outputs, two sizes.",
    head: ["Power", "Diameter", "Height"],
    rows: [
      ["7 W", "60 mm", "60 mm"],
      ["10 W", "60 mm", "60 mm"],
      ["12 W", "80 mm", "60 mm"],
      ["15 W", "80 mm", "60 mm"],
    ],
  },
  cat: "indoor",
  related: {
    title: "More from Architecture.",
    href: "/architecture#architecture-range",
    link: "See the range",
    // the client's shortlist (2026-12-30), indoor pp. 67, 88, 40 and 154
    items: [
      { name: "Illume", kind: "Wallwasher", img: { src: "/images/chrono/illume.webp", w: 243, h: 468 } },
      { name: "Hint", kind: "Surface-mounted downlight", img: { src: "/images/chrono/hint-black.webp", w: 349, h: 399 } },
      { name: "Staller", kind: "Commercial downlight", img: { src: "/images/chrono/staller.webp", w: 506, h: 630 } },
      { name: "Dorado", kind: "Decorative track", img: { src: "/images/chrono/dorado.webp", w: 1042, h: 626 } },
    ],
  },
};
