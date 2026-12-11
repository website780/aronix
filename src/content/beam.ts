/**
 * Chapter 03 — Beam. The same Pinnacle COB as chapter 02 (catalogue beams
 * 15° · 24° · 38° · 55°), recessed in the ceiling and tilted at a painting.
 *
 * Geometry used everywhere (copy, 3D, diagram):
 *   throw  d = (ceiling − aim height) / cos(tilt)
 *   beam   Ø = 2 · d · tan(beam / 2)      (diameter across the beam at the aim point)
 */

export type BeamId = 15 | 24 | 38 | 55;

export const BEAMS: { deg: BeamId; name: string; use: string }[] = [
  { deg: 15, name: "Spot", use: "A single object, a detail" },
  { deg: 24, name: "Narrow flood", use: "Sculpture, a small canvas" },
  { deg: 38, name: "Flood", use: "Large artworks, tables" },
  { deg: 55, name: "Wide flood", use: "Walls and general light" },
];

/** The scene: museum-practice aiming and a statement canvas. Metres. */
export const ROOM = {
  /** tilt of the fitting from vertical — the usual 30° for wall art */
  tilt: 30,
  /** centre of the painting, at eye level */
  aim: 1.6,
  art: { w: 1.2, h: 0.9 },
  ceiling: { min: 2.4, max: 6, step: 0.1, initial: 3 },
  initialBeam: 24 as BeamId,
};

const rad = (deg: number) => (deg * Math.PI) / 180;

export function beamGeometry(ceiling: number, beam: number) {
  const throwD = (ceiling - ROOM.aim) / Math.cos(rad(ROOM.tilt));
  const diameter = 2 * throwD * Math.tan(rad(beam / 2));
  /** fitting's distance out from the wall */
  const offset = (ceiling - ROOM.aim) * Math.tan(rad(ROOM.tilt));
  return { throwD, diameter, offset };
}

/** What the pool does to the painting, judged on its width. */
export function beamVerdict(diameter: number) {
  const r = diameter / ROOM.art.w;
  if (r < 0.72) return { label: "Picks out a detail", body: "The centre of the canvas glows and the edges fall into shadow." };
  if (r < 1.3) return { label: "Frames the painting", body: "The light stops close to the edges of the canvas." };
  if (r < 2.4) return { label: "Painting and a halo", body: "The whole canvas, with a soft ring of light on the wall around it." };
  return { label: "Washes the wall", body: "The light covers the wall, and the painting becomes part of the room." };
}

export const fmtM = (m: number) => `${m.toFixed(2)} m`;
