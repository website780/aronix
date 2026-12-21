/**
 * Featured collection: Pinnacle COB, the Hotel series downlight (Indoor
 * catalogue Oct 2026, pp. 49–50; specs in content/catalogue.ts).
 *
 * The pictures are stills rendered from our own 3D model of the fitting
 * (components/anatomy), because the catalogue's product images are too small
 * for close-ups. Swap them for the client's photography when it arrives.
 */
export const FEATURED = {
  productId: "pinnacle-cob",
  family: "cob-downlights",
  hero: { src: "/images/featured/pinnacle-hero.webp", w: 2000, h: 1375, alt: "Pinnacle COB downlight, lit, seen from below at an angle" },
  /** the catalogue's size table (p. 49); trimless outer diameters from p. 50 */
  sizes: [
    { watts: "7 W", cutout: 55, outer: 65, height: 78 },
    { watts: "12 · 15 W", cutout: 75, outer: 85, height: 96 },
    { watts: "18 · 24 W", cutout: 95, outer: 105, height: 110 },
  ],
  details: [
    {
      id: "installed",
      src: "/images/featured/pinnacle-installed.webp",
      w: 1600,
      h: 1200,
      alt: "Pinnacle set into a ceiling, lit, its source hidden deep in the reflector",
      title: "You see the light, not the fitting.",
      body: "A deep reflector sets the source far back in the fitting. From across the room you see the light on the wall, not the point that makes it.",
    },
    {
      id: "exploded",
      src: "/images/featured/pinnacle-exploded.webp",
      w: 1200,
      h: 1560,
      alt: "Pinnacle taken apart: driver, heatsink, COB, optic, reflector and trim",
      title: "Six parts, one fitting.",
      body: "Driver, heatsink, COB, optic, reflector and trim. The trim opens from the front, so the optic can be serviced from below.",
    },
  ],
  finishes: [
    { id: "white-black", src: "/images/featured/pinnacle-finish-white-black.webp", body: "White", reflector: "Shiny black" },
    { id: "white-chrome", src: "/images/featured/pinnacle-finish-white-chrome.webp", body: "White", reflector: "Chrome" },
    { id: "black-black", src: "/images/featured/pinnacle-finish-black-black.webp", body: "Black", reflector: "Shiny black" },
  ],
} as const;

/** the spec rows shown beside the hero, in this order (labels from catalogue.ts) */
export const FEATURED_SPECS = ["Power", "Beam", "Colour rendering", "Colour temperature", "Control", "Cut-out"] as const;
