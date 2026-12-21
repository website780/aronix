import { INDOOR, OUTDOOR, type RangeItem } from "@/legacy/home-2026-12-21/content/range";

/**
 * The building in section: an illustrative hotel, cut through and lit only
 * with the range, so every indoor family and outdoor series appears in a
 * place it suits. Which luminaire goes where is our editorial suggestion (the
 * catalogues don't prescribe it); the families themselves and their kinds come
 * from src/content/range.ts.
 *
 * The order is the visitor's: from the gate, through the building, to the roof.
 * Indices are shared with the 3D rig (building-rig.ts), so keep them in step.
 */
export type Space = {
  id: string;
  name: string;
  /** the shorter name written in the drawing */
  tag: string;
  /** what the light does here, one sentence */
  line: string;
  /** range ids (INDOOR / OUTDOOR) */
  families: string[];
};

export const SPACES: Space[] = [
  {
    id: "approach",
    name: "Approach",
    tag: "Approach",
    line: "Post-tops along the drive, bollards beside the path, in-ground markers at its edges and a spike lifting the tree.",
    families: ["urbe", "orto", "passo"],
  },
  {
    id: "facade",
    name: "Façade",
    tag: "Façade",
    line: "Narrow projectors graze the façade from the ground; up-down lights frame the entrance.",
    families: ["acuta", "varco"],
  },
  {
    id: "lobby",
    name: "Lobby",
    tag: "Lobby",
    line: "Recessed COB downlights pool light on the floor; a wall washer draws out the stone behind the desk.",
    families: ["cob-downlights", "wall-washers"],
  },
  {
    id: "gallery",
    name: "Gallery",
    tag: "Gallery",
    line: "Track spots, aimed one by one at the work on the walls and the piece in the middle.",
    families: ["track"],
  },
  {
    id: "restaurant",
    name: "Restaurant & bar",
    tag: "Restaurant",
    line: "Magnetic track over the bar, a suspended profile over the tables and strip under the counter.",
    families: ["magnetic", "profiles", "strip-neon"],
  },
  {
    id: "corridor",
    name: "Corridor",
    tag: "Corridor",
    line: "Surface cylinders down the corridor, with no ceiling cut-outs to make.",
    families: ["surface-cylinders"],
  },
  {
    id: "suite",
    name: "Suite",
    tag: "Suite",
    line: "A multi-head laser over the bed wall and a strip cove behind the headboard.",
    families: ["laser-linear", "strip-neon"],
  },
  {
    id: "rooftop",
    name: "Rooftop pool",
    tag: "Rooftop",
    line: "Submersible lights in the pool and wall lights on the stair core.",
    families: ["acqua", "sera"],
  },
];

/** short names for the list rows */
const SHORT: Record<string, string> = {
  "cob-downlights": "COB",
  "laser-linear": "Lasers",
  "wall-washers": "Wall washers",
  "surface-cylinders": "Surface",
  track: "Track",
  magnetic: "Magnetic",
  "strip-neon": "Strip",
  profiles: "Profiles",
};

const ALL = [...INDOOR, ...OUTDOOR];
export const family = (id: string): RangeItem => ALL.find((f) => f.id === id)!;
export const shortName = (id: string) => SHORT[id] ?? family(id).name;
