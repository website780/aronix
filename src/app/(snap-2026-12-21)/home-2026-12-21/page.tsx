import { Loader } from "@/legacy/home-2026-12-21/components/loader/Loader";
import { Hero } from "@/legacy/home-2026-12-21/components/hero/Hero";
import { Anatomy } from "@/legacy/home-2026-12-21/components/anatomy/Anatomy";
import { BrandIntro } from "@/legacy/home-2026-12-21/components/sections/BrandIntro";
import { Villa } from "@/legacy/home-2026-12-21/components/villa/Villa";
import { Finder } from "@/legacy/home-2026-12-21/components/finder/Finder";
import { Measure } from "@/legacy/home-2026-12-21/components/sections/Measure";
import { Applications } from "@/legacy/home-2026-12-21/components/sections/Applications";
import { Projects } from "@/legacy/home-2026-12-21/components/sections/Projects";
import { Why } from "@/legacy/home-2026-12-21/components/sections/Why";
import { Contact } from "@/legacy/home-2026-12-21/components/sections/Contact";
import { Footer } from "@/legacy/home-2026-12-21/components/layout/Footer";
import { EnquiryModal } from "@/legacy/home-2026-12-21/components/enquiry/EnquiryModal";

/**
 * Frozen copy of the homepage as it stood on 2026-12-21 (commit d83ed39), before the
 * client's "Aronix website changes" brief. Viewable at /home-2026-12-21; its components,
 * content and styles are copies in src/legacy/home-2026-12-21, so the live site never
 * reaches it. Delete this route group and that folder to remove it.
 */
export default function Home20261221() {
  return (
    <>
      <Loader />
      <main className="relative z-10">
        <Hero />
        <Anatomy />
        <BrandIntro />
        <Finder />
        <Villa />
        <Measure />
        <Applications />
        <Projects />
        <Why />
        <Contact />
      </main>
      <Footer />
      <EnquiryModal />
    </>
  );
}
