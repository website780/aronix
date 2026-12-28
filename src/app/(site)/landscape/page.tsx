import type { Metadata } from "next";
import { PAGES } from "@/content/pages";
import { PageStart } from "@/components/pages/PageStart";
import { PageHero } from "@/components/pages/PageHero";
import { Kinds } from "@/components/pages/Kinds";
import { Finder } from "@/components/finder/Finder";
import { Facade } from "@/components/pages/Facade";
import { Facts } from "@/components/pages/Facts";
import { CatalogueBand } from "@/components/pages/CatalogueBand";
import { NextDoor } from "@/components/pages/Doors";
import { Footer } from "@/components/layout/Footer";
import { EnquiryModal } from "@/components/enquiry/EnquiryModal";

const page = PAGES.landscape;

export const metadata: Metadata = {
  title: "Landscape lighting | Aronix",
  description: "Bollards, garden spikes, façade projectors, in-ground, pool and post-top lights in warm 3000 K, from IP65 to IP68. Designed and made in Mumbai.",
};

/**
 * Landscape (the client, 2026-12-28): the kinds of light, the range, what a beam does to a façade,
 * the facts to settle first, the catalogue, and the way to the other page.
 */
export default function Landscape() {
  return (
    <>
      <PageStart />
      <main className="relative z-10">
        <PageHero page={page} />
        <Kinds page={page} />
        <Finder of="outdoor" title={page.range} />
        <Facade />
        <Facts page={page} />
        <CatalogueBand page={page} />
        <NextDoor id={page.other} />
      </main>
      <Footer top={page.id} />
      <EnquiryModal />
    </>
  );
}
