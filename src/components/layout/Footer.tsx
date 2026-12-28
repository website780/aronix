import { Logo } from "@/components/brand/Logo";
import { CONTACT, SOCIALS } from "@/content/homepage";
import { EnquireButton } from "@/components/enquiry/EnquireButton";
import { SiteLink } from "@/components/layout/SiteLink";
import { SocialIcon } from "@/components/ui/SocialIcon";

/** the pages only, no list of products (the client, 2026-12-28): the way on is the catalogue */
const COLUMNS = [
  { title: "Lighting", links: [["Landscape", "/landscape"], ["Architecture", "/architecture"]] },
  { title: "Aronix", links: [["About", "/about"], ["Applications", "/applications"]] },
];

/** `top` is the id of the page's first section, for the link back up */
export function Footer({ top = "top" }: { top?: string }) {
  return (
    <footer className="site-footer surface-brand relative z-10">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="ft-grid">
          <div className="ft-brand">
            <Logo className="ft-logo h-9 w-auto" />
            <p className="ft-line">Architectural LED lighting, designed and made in Mumbai.</p>
            <div className="ft-contacts">
              <p className="ft-contact">
                {CONTACT.phones.map((p) => (
                  <a key={p.href} href={p.href}>
                    {p.label}
                  </a>
                ))}
              </p>
              <p className="ft-contact">
                {CONTACT.emails.map((e) => (
                  <a key={e} href={`mailto:${e}`}>
                    {e}
                  </a>
                ))}
              </p>
            </div>
            <ul className="ft-social" aria-label="Aronix on social media">
              {SOCIALS.map((s) => (
                <li key={s.id}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} title={s.name}>
                    <SocialIcon id={s.id} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title} className="ft-col">
              <p className="ft-title">{c.title}</p>
              <ul>
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    <SiteLink href={href}>{label}</SiteLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="ft-ask">
            <p className="ft-title">Catalogue</p>
            <p className="ft-ask__line">The full range, Landscape and Architecture.</p>
            <EnquireButton className="btn-lamp" prefill={{ topic: "Landscape and Architecture catalogues", catalogues: ["outdoor", "indoor"] }}>
              Request the catalogue
            </EnquireButton>
          </div>
        </div>
        <div className="ft-base">
          <p>© 2026 Aronix. All rights reserved.</p>
          <a href={`#${top}`} className="ft-top">
            Back to top <span aria-hidden>↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
