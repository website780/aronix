import { MAP_PIN, MAPS } from "@/content/maps";

export type MapId = keyof typeof MAPS;

/** the one landmark named on each map: where its words start, in map units */
const LANDMARK: Record<MapId, { name: string; x: number; y: number; dot?: [number, number] }> = {
  andheri: { name: "Link Road", x: 218, y: 92 },
  dahisar: { name: "Dahisar station", x: 166, y: 139, dot: [157, 139] },
};

/** A quiet street map: roads, water, one landmark and the Aronix pin. */
export function PlaceMap({ id }: { id: MapId }) {
  const m = MAPS[id];
  const l = LANDMARK[id];
  return (
    <>
      <svg viewBox="0 0 320 200" aria-hidden>
        <path className="pm-river" d={m.river} />
        <path className="pm-road" strokeWidth="1.4" d={m.minor} />
        <path className="pm-road" strokeWidth="3" d={m.mid} />
        <path className="pm-road" strokeWidth="6" d={m.main} />
        <path className="pm-rail" d={m.rail} />
        {l.dot ? <circle className="pm-stop" cx={l.dot[0]} cy={l.dot[1]} r="3.4" /> : null}
        <circle className="pm-halo" cx={MAP_PIN.x} cy={MAP_PIN.y} r="13" />
        <circle className="pm-pin" cx={MAP_PIN.x} cy={MAP_PIN.y} r="5" />
      </svg>
      <span style={{ left: `${l.x / 3.2}%`, top: `${l.y / 2}%` }}>{l.name}</span>
    </>
  );
}
