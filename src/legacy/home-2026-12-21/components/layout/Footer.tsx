import { Logo } from "@/legacy/home-2026-12-21/components/brand/Logo";
import { CONTACT } from "@/legacy/home-2026-12-21/content/homepage";
import { EnquireButton } from "@/legacy/home-2026-12-21/components/enquiry/EnquireButton";

const COLUMNS = [
  { title: "Indoor", links: [["COB downlights", "#range"], ["Lasers and wall washers", "#range"], ["Track and magnetic", "#range"], ["Strip, neon and profiles", "#range"]] },
  { title: "Outdoor", links: [["Façade and wall", "#range"], ["Bollards and paths", "#range"], ["Pool and in-ground", "#range"], ["Street and post-top", "#range"]] },
  { title: "Aronix", links: [["About", "#about"], ["Applications", "#applications"]] },
] as const;

export function Footer() {
  return (
    <footer className="site-footer surface-paper relative z-10">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="ft-grid">
          <div className="ft-brand">
            <Logo className="ft-logo h-6 w-auto" />
            <p className="ft-line">Architectural LED lighting, designed and made in Mumbai.</p>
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
                    <a href={href} data-range={c.title === "Indoor" || c.title === "Outdoor" ? c.title.toLowerCase() : undefined}>
                      {label}
                    </a>
                  </li>
                ))}
                {c.title === "Aronix" ? (
                  <li>
                    <EnquireButton prefill={{ topic: "Indoor and outdoor catalogues", catalogues: ["indoor", "outdoor"] }}>Catalogues</EnquireButton>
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
