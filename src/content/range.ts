/**
 * The range on the homepage: the indoor families and outdoor series, as the
 * Oct 2026 catalogues group them (indoor contents pages 15–18, outdoor index
 * page 2). Images are the catalogues' own product cut-outs, trimmed into
 * public/images/range; they are small (about 200 px), so swap them for the
 * client's product photography when it arrives.
 *
 * `href` points at the finder for now; it becomes the category page once the
 * inner pages exist.
 */
export type RangeItem = {
  id: string;
  name: string;
  /** the label on the family's filter tile */
  short: string;
  /** a short classifier shown on the index row: how it mounts or what it is */
  kind: string;
  line: string;
  img: { w: number; h: number };
  /** catalogue pages: indoor from its contents (pp. 15–18), outdoor from the
   *  printed page numbers on each series' own pages (its index on p. 2 is off) */
  pages: string;
  /** the outdoor series' opening line, from its first catalogue page */
  tagline?: string;
  href: string;
};

export const INDOOR: RangeItem[] = [
  { id: "cob-downlights", name: "COB downlights", short: "COB downlights", kind: "Recessed · adjustable · trimless", line: "Fixed, adjustable, trimless and commercial COBs, down to mini.", img: { w: 192, h: 222 }, pages: "22–63, 104–123", href: "#luminaires" },
  { id: "laser-linear", name: "Laser lights", short: "Lasers", kind: "Recessed · trimless", line: "Multi-head lasers, recessed or trimless, for precise accents.", img: { w: 488, h: 338 }, pages: "77–85", href: "#luminaires" },
  { id: "wall-washers", name: "Wall washers and grazers", short: "Wall washers", kind: "Asymmetric · grazer", line: "Wall washers and curtain grazers for even vertical light.", img: { w: 371, h: 215 }, pages: "64–76, 167–168", href: "#luminaires" },
  { id: "surface-cylinders", name: "Surface and cylinders", short: "Surface", kind: "Surface", line: "COB and SMD surface downlights for open ceilings.", img: { w: 204, h: 278 }, pages: "86–99", href: "#luminaires" },
  { id: "track", name: "Track lights", short: "Track", kind: "Track · surface · conceal", line: "Adjustable track spots for galleries, retail and residences.", img: { w: 168, h: 263 }, pages: "124–126", href: "#luminaires" },
  { id: "magnetic", name: "Magnetic track", short: "Magnetic", kind: "48 V · 25, 10, 5 mm", line: "25, 10 and 5 mm 48 V systems, straight or on ARC curves.", img: { w: 168, h: 238 }, pages: "127–149", href: "#luminaires" },
  { id: "strip-neon", name: "LED strip and neon", short: "Strip and neon", kind: "Strip · neon · drivers", line: "Strips, neon from 6 × 12 to 20 × 20 mm, and SMPS drivers.", img: { w: 461, h: 266 }, pages: "156–166, 169–174", href: "#luminaires" },
  { id: "profiles", name: "Profiles", short: "Profiles", kind: "Recessed · surface · suspended", line: "Customised aluminium profiles: recessed, surface and pendant.", img: { w: 640, h: 492 }, pages: "175–190", href: "#luminaires" },
];

export const OUTDOOR: RangeItem[] = [
  { id: "sera", name: "SERA", short: "SERA", kind: "Wall", tagline: "Light as ambience, for the spaces guests remember.", line: "Decorative wall luminaires for hotels, lobbies and premium interiors.", img: { w: 541, h: 204 }, pages: "1–17", href: "#luminaires" },
  { id: "varco", name: "VARCO", short: "VARCO", kind: "Up-down · bulkhead", tagline: "The light of arriving: gates, walls and entrances.", line: "Up-down lights and bulkheads for boundaries and entries.", img: { w: 190, h: 209 }, pages: "18–34", href: "#luminaires" },
  { id: "orto", name: "ORTO", short: "ORTO", kind: "Bollard · spike", tagline: "Light that rises from the garden floor.", line: "Bollards, spikes and accents for planting, lawns and approaches.", img: { w: 55, h: 392 }, pages: "35–55", href: "#luminaires" },
  { id: "acuta", name: "ACUTA", short: "ACUTA", kind: "Façade · projector", tagline: "Light aimed, grazed and washed across a surface.", line: "Adjustable projectors and façade luminaires for elevations and columns.", img: { w: 184, h: 217 }, pages: "56–68", href: "#luminaires" },
  { id: "passo", name: "PASSO", short: "PASSO", kind: "Footlight · in-ground", tagline: "The path appears. The source disappears.", line: "Footlights and in-ground luminaires for steps, walkways and edges.", img: { w: 154, h: 226 }, pages: "69–87", href: "#luminaires" },
  { id: "acqua", name: "ACQUA", short: "ACQUA", kind: "Pool · IP68", tagline: "Light made for water, calm and submerged.", line: "Pool, fountain and water-feature luminaires, fully submersible.", img: { w: 160, h: 173 }, pages: "88–95", href: "#luminaires" },
  { id: "urbe", name: "URBE", short: "URBE", kind: "Post-top · street", tagline: "The considered light of shared space.", line: "Post-top and street luminaires for campuses, parks and townships.", img: { w: 205, h: 234 }, pages: "96–108", href: "#luminaires" },
];

export const rangeImage = (id: string) => `/images/range/${id}.webp`;

/**
 * Figures for the brand intro, each traceable to the catalogues: outdoor
 * index p.2 (124 products, 7 series, IP65–68), indoor pp. 8–9 (CCT bands,
 * >95 CRI tier).
 */
/** The brand intro's figures, set like a datasheet: what it is, the value, a note. */
export const FACTS = [
  { title: "Outdoor range", value: 124, note: "luminaires in seven named series" },
  { title: "Indoor range", value: 8, note: "families, from COB downlights to custom profiles" },
  { title: "Colour temperature", value: null, text: "1800–6000", unit: "K", note: "from warm-dim to tunable white" },
  { title: "Protection", value: null, text: "IP68", note: "fully submersible, for pools and water features in ACQUA" },
] as const;
