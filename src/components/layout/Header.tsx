import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { SiteLink } from "@/components/layout/SiteLink";
import { EnquireButton } from "@/components/enquiry/EnquireButton";
import type { EnquiryPrefill } from "@/lib/enquire";

// The client's names (2026-12-22) for the outdoor and indoor halves of the range, each
// on its own page; Landscape comes first everywhere (2026-12-28).
const NAV = [
  ["Landscape", "/landscape"],
  ["Architecture", "/architecture"],
  ["Applications", "/applications"],
  ["About", "/about"],
] as const;

const CATALOGUES_PREFILL = { topic: "Landscape and Architecture catalogues", catalogues: ["outdoor", "indoor"] } satisfies EnquiryPrefill;

export function Header() {
  return (
    <header className="site-header fixed inset-x-0 top-0 z-50">
      <div className="site-header__bar flex items-center justify-between">
        <Link href="/" aria-label="Aronix — home" className="site-logo">
          {/* 122 px wide: the brand book's minimum on screen is 120 */}
          <Logo className="h-[31px] w-auto" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {NAV.map(([label, href]) => (
            <SiteLink key={label} href={href} className="nav-link">
              {label}
            </SiteLink>
          ))}
          <EnquireButton className="nav-link" prefill={CATALOGUES_PREFILL}>
            Catalogue
          </EnquireButton>
        </nav>

        <div className="flex items-center gap-2 md:gap-3">
          <EnquireButton className="btn-ghost inline-flex">Enquire</EnquireButton>
          <MobileMenu>
            {NAV.map(([label, href]) => (
              <SiteLink key={label} href={href} className="menu-link">
                {label}
              </SiteLink>
            ))}
            <EnquireButton className="menu-link" prefill={CATALOGUES_PREFILL}>
              Catalogue
            </EnquireButton>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
