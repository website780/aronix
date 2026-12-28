/**
 * The façade on the Landscape page: Spectra projectors at the foot of every
 * pier. Beams and wattages are from the Outdoor catalogue (pp. 59-61); the
 * building, its piers and floors are ours, for the drawing.
 *
 * Geometry: a beam of angle θ is 2 · h · tan(θ / 2) wide at height h, so two
 * beams a bay apart touch at (bay / 2) / tan(θ / 2).
 */
export type FacadeBeam = 5 | 15 | 30 | 60;
export const FACADE = {
  beams: [5, 15, 30, 60] as const satisfies readonly FacadeBeam[],
  /** which Spectra gives that beam */
  watts: { 5: "4 to 100 W", 15: "4 to 36 W", 30: "24 to 100 W", 60: "72 and 100 W" } as Record<FacadeBeam, string>,
  /** metres */
  bay: 4,
  floor: 3.2,
  height: { min: 6, max: 30, step: 1, initial: 14 },
  beam: 15 as FacadeBeam,
};

const half = (deg: number) => Math.tan((deg / 2) * (Math.PI / 180));
export const widthAt = (h: number, deg: number) => 2 * h * half(deg);
export const meetAt = (deg: number) => FACADE.bay / 2 / half(deg);

export function facadeVerdict(h: number, deg: number) {
  const meet = meetAt(deg);
  if (meet > h && meet < h * 1.25) return { label: "Lines that soften", body: "Crisp at the base. The beams widen as they climb and almost meet at the top." };
  if (meet > h) return { label: "Separate lines", body: "Each pier carries its own line of light, and the wall between stays dark." };
  if (meet > h * 0.3) return { label: "Lines that join", body: `Crisp at the base. From ${meet.toFixed(1)} m up, the beams become one surface of light.` };
  return { label: "An even wash", body: "The beams overlap almost from the ground, so the whole wall lifts together." };
}
