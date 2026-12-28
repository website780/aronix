import { INDOOR, OUTDOOR, type RangeItem, type RangePage } from "@/content/range";
import type { CatId, ProjectType } from "@/lib/enquire";

/**
 * The two inner pages, Landscape (the Outdoor catalogue) and Architecture (the
 * Indoor one). Every line is the client's: the opening lines are from their
 * website copy (2026-12-28, "Brand introduction"), the kinds of light and the
 * guidance from the Oct 2026 catalogues. The photos in public/images/pages are
 * the catalogues' own scenes; the two opening photos are the client's
 * application photos.
 */
/** the line drawing above each fact, in components/pages/FactIcon */
export type FactIconId = "weather" | "evening" | "beams" | "voltage" | "kelvin" | "colour" | "glare" | "layers";

export type SitePage = {
  id: RangePage;
  cat: CatId;
  title: string;
  /** under the title */
  line: string;
  hero: { src: string; at: string };
  /** its photo in the homepage banner, upright */
  door: { src: string; at: string };
  kinds: { title: string; items: RangeItem[] };
  range: string;
  facts: { title: string; items: { icon: FactIconId; title: string; body: string }[] };
  catalogue: { text: string; photo: { src: string; at: string } };
  enquiry: ProjectType | undefined;
  other: RangePage;
};

export const pagePath = (id: RangePage) => `/${id}`;
export const kindPhoto = (r: RangeItem) => `/images/pages/${r.slug}.webp`;

export const PAGES: Record<RangePage, SitePage> = {
  landscape: {
    id: "landscape",
    cat: "outdoor",
    title: "Landscape",
    line: "Precision-engineered lighting systems for architectural exteriors and landscape applications.",
    hero: { src: "/images/applications/facade.webp", at: "50% 60%" },
    door: { src: "/images/pages/up-down.webp", at: "50% 42%" },
    kinds: { title: "Seven ways to light the outdoors.", items: OUTDOOR },
    range: "The Landscape range.",
    // Outdoor catalogue: the index (p. 2) and the pages of each fitting
    facts: {
      title: "Made to stay outside.",
      items: [
        { icon: "weather", title: "IP65 to IP68", body: "IP65 and IP66 on walls, façades and in gardens, up to IP68 for the lights that live under water." },
        { icon: "evening", title: "Warm 3000 K", body: "One warm white from the gate to the garden, so the whole site reads as one evening." },
        { icon: "beams", title: "5° to 120°", body: "Narrow beams that climb a column, wide ones that settle over a path." },
        { icon: "voltage", title: "12 V and 24 V", body: "Pool lights run on 12 V. Zess Wallwasher runs on 24 V, and Fit Spike is available in it too." },
      ],
    },
    catalogue: { text: "Every outdoor light we make, for gates, gardens, façades and pools.", photo: { src: "/images/pages/catalogue-landscape.webp", at: "30% 60%" } },
    enquiry: "Façade & Landscape",
    other: "architecture",
  },
  architecture: {
    id: "architecture",
    cat: "indoor",
    title: "Architecture",
    line: "Architectural lighting systems designed for seamless integration, optical precision and visual comfort.",
    hero: { src: "/images/applications/residential.webp", at: "50% 45%" },
    door: { src: "/images/pages/architecture.webp", at: "50% 38%" },
    kinds: { title: "Eight ways to light a room.", items: INDOOR },
    range: "The Architecture range.",
    // the principles at the front of the Indoor catalogue (pp. 5-10), as in GUIDE
    facts: {
      title: "What to settle first.",
      items: [
        { icon: "kelvin", title: "Kelvin is emotion", body: "2200 to 2700 K for lounges and fine dining, 3000 K for premium retail and art walls, 4000 K and up for workspaces." },
        { icon: "colour", title: "Colour you can trust", body: "High CRI keeps stone, wood, fabric and skin true. Selected fixtures reach CRI 95+." },
        { icon: "glare", title: "Glare is not brightness", body: "Deep-recess optics and black anti-glare cones keep the source out of sight lines." },
        { icon: "layers", title: "Three layers", body: "Ambient for comfort, accent for meaning, task for clarity. Fewer fixtures, placed better." },
      ],
    },
    catalogue: { text: "Every indoor light we make, for homes, hotels, offices and shops.", photo: { src: "/images/pages/catalogue-architecture.webp", at: "50% 52%" } },
    enquiry: undefined,
    other: "landscape",
  },
};
