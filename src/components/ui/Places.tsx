import type { CSSProperties } from "react";
import { CONTACT } from "@/content/homepage";
import { MUMBAI, PINS } from "@/content/maps";

const at = (id: keyof typeof PINS) => ({ "--x": PINS[id].x, "--y": PINS[id].y }) as CSSProperties;

/** Both Aronix addresses: words only in "Start a project"; on the About page each one stands beside its pin. */
export function Places({ className = "c-places" }: { className?: string }) {
  return (
    <ul className={`${className} pre`} data-reveal>
      {CONTACT.places.map((p) => (
        <li key={p.name} style={at(p.map)}>
          <h3 className="c-sub">{p.name}</h3>
          <address>{p.address}</address>
          <a href={p.link} target="_blank" rel="noopener noreferrer" aria-label={`View on Google Maps: ${p.name}`} className="link-arrow">
            View on Google Maps
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** One quiet map for both: Mumbai's coast in two tones and a pin each. Why it needs no map credit: src/content/maps.ts. */
export function PlacesMap() {
  return (
    <div className="vs-map" aria-hidden>
      <svg viewBox="0 0 1 1">
        <path className="vs-shore vs-shore--far" d={MUMBAI.land} />
        <path className="vs-shore" d={MUMBAI.land} />
        <path className="vs-land" d={MUMBAI.land} />
        <path className="vs-creek" d={MUMBAI.creek} />
      </svg>
      {CONTACT.places.map((p) => (
        <span key={p.map} className="vs-pin" style={at(p.map)}>
          <span>{PINS[p.map].area}</span>
        </span>
      ))}
    </div>
  );
}
