import { Loader } from "@/components/loader/Loader";
import { OpeningFilm } from "@/components/hero/OpeningFilm";
import { Hero } from "@/components/hero/Hero";
import { Customiser } from "@/components/anatomy/Customiser";
import { BrandIntro } from "@/components/sections/BrandIntro";
import { Villa } from "@/components/villa/Villa";
import { Doors } from "@/components/pages/Doors";
import { Measure } from "@/components/sections/Measure";
import { Applications } from "@/components/sections/Applications";
import { Projects } from "@/components/sections/Projects";
import { Why } from "@/components/sections/Why";
import { Contact } from "@/components/sections/Contact";
import { Footer } from "@/components/layout/Footer";
import { EnquiryModal } from "@/components/enquiry/EnquiryModal";

/**
 * The homepage, in the order of the client's brief (2026-12-21), under the
 * opening film asked for on 2026-12-28: the Smart Control scenes, the villa
 * after sunset, the applications, the downlight customiser, the two ways into
 * the range (Landscape and Architecture, each its own page; above the brand
 * since the client's note of 2026-12-30), the brand, made to measure, projects,
 * why Aronix, and the enquiry. Earlier versions stay
 * frozen at /home-old (23 Dec), /home-2026-12-21 and /home-2026-12-09.
 */
export default function Home() {
  return (
    <>
      <Loader />
      <main className="relative z-10">
        <OpeningFilm />
        <Hero />
        <Villa />
        <Applications />
        <Customiser />
        <Doors />
        <BrandIntro />
        <Measure />
        <Projects />
        <Why />
        <Contact />
      </main>
      <Footer />
      <EnquiryModal />
    </>
  );
}
