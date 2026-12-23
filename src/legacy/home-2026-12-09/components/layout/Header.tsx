import Link from "next/link";
import { Logo } from "@/legacy/home-2026-12-09/components/brand/Logo";
import { LightSwitch } from "@/legacy/home-2026-12-09/components/ui/LightSwitch";

const NAV = ["Indoor", "Outdoor", "Smart Control", "Projects", "Catalogue"];

export function Header() {
  return (
    <header className="site-header fixed inset-x-0 top-0 z-50">
      <div className="flex h-20 items-center justify-between px-5 md:h-24 md:px-10">
        <Link href="/" aria-label="Aronix — home" className="text-bone">
          <Logo className="h-[17px] w-auto md:h-[19px]" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {NAV.map((item) => (
            <a key={item} href="#" className="nav-link">
              {item}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-4 md:gap-5">
          <span className="eyebrow hidden !text-[10px] md:inline" aria-hidden>
            Lights
          </span>
          <LightSwitch size="sm" label="Lights" />
          <a href="#" className="btn-ghost hidden md:inline-flex">
            Enquire
          </a>
        </div>
      </div>
    </header>
  );
}
