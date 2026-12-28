import type { Metadata } from "next";
import { PAGES } from "@/content/pages";
import { PageStart } from "@/components/pages/PageStart";
import { PageHero } from "@/components/pages/PageHero";
import { Kinds } from "@/components/pages/Kinds";
import { Finder } from "@/components/finder/Finder";
import { Beam } from "@/components/beam/Beam";
import { Facts } from "@/components/pages/Facts";
import { CatalogueBand } from "@/components/pages/CatalogueBand";
import { NextDoor } from "@/components/pages/Doors";
import { Footer } from "@/components/layout/Footer";
import { EnquiryModal } from "@/components/enquiry/EnquiryModal";

const page = PAGES.architecture;

export const metadata: Metadata = {
  title: "Architecture lighting | Aronix",
  description: "COB downlights, laser lights, wall washers, magnetic track, LED strip and customised profiles. Designed and made in Mumbai.",
};

/**
 * Architecture (the client, 2026-12-28): the kinds of light, the range, what a beam does to a wall (3D),
 * the facts to settle first, the catalogue, and the way to the other page.
 */
export default function Architecture() {
  return (
    <>
      <PageStart />
      <main className="relative z-10">
        <PageHero page={page} />
        <Kinds page={page} />
        <Finder of="indoor" title={page.range} />
        <Beam />
        <Facts page={page} />
        <CatalogueBand page={page} />
        <NextDoor id={page.other} />
      </main>
      <Footer top={page.id} />
      <EnquiryModal />
    </>
  );
}
