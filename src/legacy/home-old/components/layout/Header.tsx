import Link from "next/link";
import { Logo } from "@/legacy/home-old/components/brand/Logo";
import { MobileMenu } from "@/legacy/home-old/components/layout/MobileMenu";
import { EnquireButton } from "@/legacy/home-old/components/enquiry/EnquireButton";
import type { EnquiryPrefill } from "@/legacy/home-old/lib/enquire";

// Indoor/Outdoor/Smart Control become inner pages; for now they land on the homepage sections
const NAV = [
  ["Indoor", "#range", "indoor"],
  ["Outdoor", "#range", "outdoor"],
  ["Applications", "#applications", undefined],
  ["About", "#about", undefined],
] as const;

const CATALOGUES_PREFILL = { topic: "Indoor and outdoor catalogues", catalogues: ["indoor", "outdoor"] } satisfies EnquiryPrefill;

export function Header() {
  return (
    <header className="site-header fixed inset-x-0 top-0 z-50">
      <div className="site-header__bar flex items-center justify-between px-5 md:px-10">
        <Link href="/home-old" aria-label="Aronix — home" className="site-logo">
          {/* 122 px wide: the brand book's minimum on screen is 120 */}
          <Logo className="h-[31px] w-auto" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {NAV.map(([label, href, tab]) => (
            <a key={label} href={href} data-range={tab} className="nav-link">
              {label}
            </a>
          ))}
          <EnquireButton className="nav-link" prefill={CATALOGUES_PREFILL}>
            Catalogue
          </EnquireButton>
        </nav>

        <div className="flex items-center gap-2 md:gap-3">
          <EnquireButton className="btn-ghost inline-flex">Enquire</EnquireButton>
          <MobileMenu>
            {NAV.map(([label, href, tab]) => (
              <a key={label} href={href} data-range={tab} className="menu-link">
                {label}
              </a>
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
