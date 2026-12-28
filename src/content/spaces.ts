import { APPLICATIONS, type Application } from "@/content/homepage";
import { INDOOR, OUTDOOR } from "@/content/range";
import type { ProjectType } from "@/lib/enquire";

/**
 * The Applications page: the five spaces of the client's website copy
 * (2026-12-28), in that order. Name, headline, text, links and lights are
 * APPLICATIONS in content/homepage, the same words as the homepage section.
 * Added here: a second photo, from the Indoor or Outdoor catalogue's own scenes,
 * and three short points each from the catalogues' guidance. Nothing else is
 * claimed: a new point needs a page to stand on.
 */
type Extra = {
  type: ProjectType;
  /** another wide photo than the homepage's, where this page already shows that one in its banner */
  wide?: string;
  /** where the wide photo is held when it is cropped */
  at: string;
  second: { src: string; at: string };
  points: { title: string; body: string }[];
};

const EXTRA: Record<string, Extra> = {
  // Indoor pp. 4, 5, 8
  hospitality: {
    type: "Hospitality",
    at: "42% 80%",
    second: { src: "/images/pages/space-hospitality.webp", at: "50% 60%" },
    points: [
      { title: "Warm white", body: "2200 to 2700 K for lounges and fine dining." },
      { title: "Light on the walls", body: "Soft vertical light eases contrast and helps people stay longer." },
      { title: "Intimate scenes", body: "Lower light invites conversation, privacy and slower time." },
    ],
  },
  // Indoor pp. 8, 9, 13
  retail: {
    type: "Retail",
    at: "50% 75%",
    second: { src: "/images/brand/atmosphere.webp", at: "50% 60%" },
    points: [
      { title: "Product first", body: "Light for the product first, for circulation second." },
      { title: "Clean white", body: "3000 K for premium retail, 3500 to 4000 K for modern stores." },
      { title: "True colour", body: "High CRI keeps fabric, wood and skin true." },
    ],
  },
  // Indoor p. 12
  residential: {
    type: "Residential",
    at: "50% 55%",
    second: { src: "/images/pages/space-residential.webp", at: "50% 50%" },
    points: [
      { title: "Ambient light", body: "For softness." },
      { title: "Task light", body: "For precision in the kitchen, at the vanity and in the study." },
      { title: "Accent light", body: "For personality, on art, niches and textures." },
    ],
  },
  // Indoor pp. 5, 8, 10, 11
  workplace: {
    type: "Workplace",
    wide: "/images/scenes/task.webp",
    at: "50% 60%",
    second: { src: "/images/pages/space-workplace.webp", at: "50% 20%" },
    points: [
      { title: "Neutral white", body: "4000 K and up for workspaces, to sharpen focus." },
      { title: "Low glare", body: "Deep-recess optics, placed outside direct sight lines." },
      { title: "Wide beams", body: "Soft ambience and general comfort." },
    ],
  },
  // Outdoor: the index (p. 2), Acuta (pp. 60-65), as on the Landscape page
  facade: {
    type: "Façade & Landscape",
    at: "50% 60%",
    second: { src: "/images/pages/wall-lights.webp", at: "50% 78%" },
    points: [
      { title: "Warm 3000 K", body: "One warm white from the gate to the garden." },
      { title: "Aimed, grazed, washed", body: "Adjustable projectors for façades, columns and elevations." },
      { title: "Made to stay outside", body: "IP65 and IP66 on walls and façades, up to IP68 under water." },
    ],
  },
};

const HREF = new Map([...INDOOR, ...OUTDOOR].map((r) => [r.id, r.href]));

export type Space = Omit<Application, "families"> & Extra & { families: { id: string; name: string; href: string }[] };

export const SPACES: Space[] = APPLICATIONS.map((a) => ({
  ...a,
  ...EXTRA[a.id],
  families: a.families.map((f) => ({ ...f, href: HREF.get(f.id)! })),
}));

/** "space-" because other sections already use the short names (#facade is on /landscape) */
export const spaceAnchor = (id: string) => `space-${id}`;
export const spacePath = (id: string) => `/applications#${spaceAnchor(id)}`;

export const SPACES_PAGE = {
  // not "applications": that is the homepage section, which stays in the document, hidden
  id: "applications-page",
  title: "Applications",
  line: "Light for the way a space is used: hotels, shops, homes, workplaces and façades.",
  // the client's studio scene: the catalogue's lobby (1415 px) looked soft across a full screen
  hero: { src: "/images/applications/workplace.webp", at: "50% 60%" },
  catalogue: { text: "The full range, Landscape and Architecture.", photo: { src: "/images/pages/catalogue-all.webp", at: "50% 60%" } },
};
