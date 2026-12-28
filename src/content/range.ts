/**
 * The range on the homepage: the indoor families and outdoor series, as the
 * Oct 2026 catalogues group them (indoor contents pages 15–18, outdoor index
 * page 2). Images are the catalogues' own product cut-outs, trimmed into
 * public/images/range; they are small (about 200 px), so swap them for the
 * client's product photography when it arrives.
 *
 * `href` opens that kind of light in the range on its own page: /landscape for
 * the outdoor catalogue, /architecture for the indoor one.
 */
export type RangePage = "landscape" | "architecture";
/** the range section's id on each page; every page keeps its own, because Next.js
 *  leaves the previous page in the document, hidden, after a navigation */
export const rangeAnchor = (page: RangePage) => `${page}-range`;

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
  /** the outdoor catalogue's series name, for the team's reference only: the
   *  page names the kind of light (the client's brief, 2026-12-21) */
  series?: string;
  /** the kind of light in the page's address (?light=…) and its photo's file name */
  slug: string;
  /** where it is used, beside its name on its page */
  place: string;
  href: string;
};

const on = (page: RangePage, items: Omit<RangeItem, "href">[]): RangeItem[] =>
  items.map((r) => ({ ...r, href: `/${page}?light=${r.slug}#${rangeAnchor(page)}` }));

export const INDOOR = on("architecture", [
  { id: "cob-downlights", name: "COB downlights", short: "COB downlights", kind: "Recessed · adjustable · trimless", line: "Fixed, adjustable, trimless and commercial COBs, down to mini.", img: { w: 192, h: 222 }, pages: "22–63, 104–123", slug: "cob-downlights", place: "Recessed ceilings" },
  { id: "laser-linear", name: "Laser lights", short: "Lasers", kind: "Recessed · trimless", line: "Multi-head lasers, recessed or trimless, for precise accents.", img: { w: 488, h: 338 }, pages: "77–85", slug: "laser-lights", place: "Precise accents" },
  { id: "wall-washers", name: "Wall washers and grazers", short: "Wall washers", kind: "Asymmetric · grazer", line: "Wall washers and curtain grazers for even vertical light.", img: { w: 371, h: 215 }, pages: "64–76, 167–168", slug: "wall-washers", place: "Walls and curtains" },
  { id: "surface-cylinders", name: "Surface and cylinders", short: "Surface", kind: "Surface", line: "COB and SMD surface downlights for open ceilings.", img: { w: 204, h: 278 }, pages: "86–99", slug: "surface", place: "Open ceilings" },
  { id: "track", name: "Track lights", short: "Track", kind: "Track · surface · conceal", line: "Adjustable track spots for galleries, retail and residences.", img: { w: 168, h: 263 }, pages: "124–126", slug: "track", place: "Galleries and retail" },
  { id: "magnetic", name: "Magnetic track", short: "Magnetic", kind: "48 V · 25, 10, 5 mm", line: "25, 10 and 5 mm 48 V systems, straight or on ARC curves.", img: { w: 168, h: 238 }, pages: "127–149", slug: "magnetic-track", place: "48 V systems" },
  { id: "strip-neon", name: "LED strip and neon", short: "Strip and neon", kind: "Strip · neon · drivers", line: "Strips, neon from 6 × 12 to 20 × 20 mm, and SMPS drivers.", img: { w: 461, h: 266 }, pages: "156–166, 169–174", slug: "strip-and-neon", place: "Coves and curves" },
  { id: "profiles", name: "Profiles", short: "Profiles", kind: "Recessed · surface · suspended", line: "Customised aluminium profiles: recessed, surface and pendant.", img: { w: 640, h: 492 }, pages: "175–190", slug: "profiles", place: "Made to size" },
]);

export const OUTDOOR = on("landscape", [
  { id: "sera", name: "Wall lights", short: "Wall lights", series: "SERA", kind: "Wall", tagline: "Light as ambience, for the spaces guests remember.", line: "Decorative wall luminaires for hotels, lobbies and premium interiors.", img: { w: 541, h: 204 }, pages: "1–17", slug: "wall-lights", place: "Walls and pathways" },
  { id: "varco", name: "Up-down and bulkhead lights", short: "Up-down", series: "VARCO", kind: "Up-down · bulkhead", tagline: "The light of arriving: gates, walls and entrances.", line: "Up-down lights and bulkheads for boundaries and entries.", img: { w: 190, h: 209 }, pages: "18–34", slug: "up-down", place: "Gates and entrances" },
  { id: "orto", name: "Bollards and spikes", short: "Bollards", series: "ORTO", kind: "Bollard · spike", tagline: "Light that rises from the garden floor.", line: "Bollards, spikes and accents for planting, lawns and approaches.", img: { w: 55, h: 392 }, pages: "35–55", slug: "bollards", place: "Gardens and lawns" },
  { id: "acuta", name: "Façade projectors", short: "Façade", series: "ACUTA", kind: "Façade · projector", tagline: "Light aimed, grazed and washed across a surface.", line: "Adjustable projectors and façade luminaires for elevations and columns.", img: { w: 184, h: 217 }, pages: "56–68", slug: "facade", place: "Façades and columns" },
  { id: "passo", name: "Footlights and in-ground", short: "In-ground", series: "PASSO", kind: "Footlight · in-ground", tagline: "The path appears. The source disappears.", line: "Footlights and in-ground luminaires for steps, walkways and edges.", img: { w: 154, h: 226 }, pages: "69–87", slug: "in-ground", place: "Steps and walkways" },
  { id: "acqua", name: "Pool and fountain lights", short: "Pool", series: "ACQUA", kind: "Pool · IP68", tagline: "Light made for water, calm and submerged.", line: "Pool, fountain and water-feature luminaires, fully submersible.", img: { w: 160, h: 173 }, pages: "88–95", slug: "pool", place: "Pools and fountains" },
  { id: "urbe", name: "Post-top and street lights", short: "Post-top", series: "URBE", kind: "Post-top · street", tagline: "The considered light of shared space.", line: "Post-top and street luminaires for campuses, parks and townships.", img: { w: 205, h: 234 }, pages: "96–108", slug: "post-top", place: "Streets and campuses" },
]);

export const rangeImage = (id: string) => `/images/range/${id}.webp`;
