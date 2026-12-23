import { Logo } from "@/components/brand/Logo";
import { CONTACT } from "@/content/homepage";
import { EnquireButton } from "@/components/enquiry/EnquireButton";

const COLUMNS = [
  { title: "Architecture", range: "indoor", links: [["COB downlights", "#range"], ["Lasers and wall washers", "#range"], ["Track and magnetic", "#range"], ["Strip, neon and profiles", "#range"]] },
  { title: "Landscape", range: "outdoor", links: [["Façade and wall", "#range"], ["Bollards and paths", "#range"], ["Pool and in-ground", "#range"], ["Street and post-top", "#range"]] },
  { title: "Aronix", range: undefined, links: [["About", "#about"], ["Applications", "#applications"]] },
] as const;

export function Footer() {
  return (
    <footer className="site-footer surface-brand relative z-10">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="ft-grid">
          <div className="ft-brand">
            <Logo className="ft-logo h-9 w-auto" />
            <p className="ft-line">Architectural LED lighting, designed and made in Mumbai.</p>
            <address className="ft-contact ft-centre">
              <span>{CONTACT.centre.name}</span>
              {CONTACT.centre.address.map((l) => (
                <span key={l}>{l}</span>
              ))}
              <a href={CONTACT.centre.map} target="_blank" rel="noopener noreferrer">
                Get directions on Google Maps
              </a>
            </address>
            <p className="ft-contact">
              <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </p>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title} className="ft-col">
              <p className="ft-title">{c.title}</p>
              <ul>
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} data-range={c.range}>
                      {label}
                    </a>
                  </li>
                ))}
                {c.title === "Aronix" ? (
                  <li>
                    <EnquireButton prefill={{ topic: "Architecture and Landscape catalogues", catalogues: ["indoor", "outdoor"] }}>Catalogues</EnquireButton>
                  </li>
                ) : null}
              </ul>
            </nav>
          ))}
        </div>
        <div className="ft-base">
          <p>© 2026 Aronix. All rights reserved.</p>
          <a href="#lights-on" className="ft-top">
            Back to top <span aria-hidden>↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
