import { Loader } from "@/legacy/home-old/components/loader/Loader";
import { Hero } from "@/legacy/home-old/components/hero/Hero";
import { Customiser } from "@/legacy/home-old/components/anatomy/Customiser";
import { BrandIntro } from "@/legacy/home-old/components/sections/BrandIntro";
import { Villa } from "@/legacy/home-old/components/villa/Villa";
import { Finder } from "@/legacy/home-old/components/finder/Finder";
import { Measure } from "@/legacy/home-old/components/sections/Measure";
import { Applications } from "@/legacy/home-old/components/sections/Applications";
import { Projects } from "@/legacy/home-old/components/sections/Projects";
import { Why } from "@/legacy/home-old/components/sections/Why";
import { Contact } from "@/legacy/home-old/components/sections/Contact";
import { Footer } from "@/legacy/home-old/components/layout/Footer";
import { EnquiryModal } from "@/legacy/home-old/components/enquiry/EnquiryModal";

/**
 * Frozen copy of the homepage as it stood on 2026-12-23 (commit 161f516), before the
 * client's revised brief of 2026-12-22. Viewable at /home-old. Nothing here is shared
 * with the live site: code, content and stylesheet are in src/legacy/home-old, photos
 * and films in public/home-old. Don't edit any of them. To remove the copy, delete
 * those two folders and this route group.
 */
export default function HomeOld() {
  return (
    <>
      <Loader />
      <main className="relative z-10">
        <Hero />
        <Villa />
        <Applications />
        <Customiser />
        <BrandIntro />
        <Finder />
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
