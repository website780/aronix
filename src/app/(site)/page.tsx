import { Loader } from "@/components/loader/Loader";
import { Hero } from "@/components/hero/Hero";
import { Anatomy } from "@/components/anatomy/Anatomy";
import { BrandIntro } from "@/components/sections/BrandIntro";
import { Villa } from "@/components/villa/Villa";
import { Finder } from "@/components/finder/Finder";
import { Measure } from "@/components/sections/Measure";
import { Applications } from "@/components/sections/Applications";
import { Projects } from "@/components/sections/Projects";
import { Why } from "@/components/sections/Why";
import { Contact } from "@/components/sections/Contact";
import { Footer } from "@/components/layout/Footer";
import { EnquiryModal } from "@/components/enquiry/EnquiryModal";

/**
 * The homepage: three dark 3D sections (the hero room, the Pinnacle COB anatomy
 * and the villa after sunset) with plain paper, white and photographic
 * business sections around them, closing on catalogues and the enquiry form.
 * The previous all-3D version stays frozen at /home-old.
 */
export default function Home() {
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
