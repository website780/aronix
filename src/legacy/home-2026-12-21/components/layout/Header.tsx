import Link from "next/link";
import { Logo } from "@/legacy/home-2026-12-21/components/brand/Logo";
import { EnquireButton } from "@/legacy/home-2026-12-21/components/enquiry/EnquireButton";
import type { EnquiryPrefill } from "@/legacy/home-2026-12-21/lib/enquire";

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
        <Link href="/" aria-label="Aronix — home" className="site-logo">
          <Logo className="h-[17px] w-auto md:h-[19px]" />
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

        <EnquireButton className="btn-ghost inline-flex">Enquire</EnquireButton>
      </div>
    </header>
  );
}
