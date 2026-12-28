import { CONTACT } from "@/content/homepage";
import { PlaceMap } from "@/components/ui/PlaceMap";

/** Both Aronix addresses, each under its map (in "Start a project" and on the About page). Why no map credit is needed: src/content/maps.ts. */
export function Places() {
  return (
    <ul className="c-places pre" data-reveal>
      {CONTACT.places.map((p) => (
        <li key={p.name}>
          {/* the same link as the words below, so it is left out for keyboards and screen readers */}
          <a href={p.link} target="_blank" rel="noopener noreferrer" className="c-map" tabIndex={-1} aria-hidden>
            <PlaceMap id={p.map} />
          </a>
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
