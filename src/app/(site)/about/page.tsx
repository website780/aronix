import type { Metadata } from "next";
import { ABOUT } from "@/content/about";
import { PageStart } from "@/components/pages/PageStart";
import { Opening } from "@/components/pages/PageHero";
import { Direction, Making, Story, Values, Visit } from "@/components/pages/About";
import { Doors } from "@/components/pages/Doors";
import { Footer } from "@/components/layout/Footer";
import { EnquiryModal } from "@/components/enquiry/EnquiryModal";

export const metadata: Metadata = {
  title: "About | Aronix",
  description: "Aronix designs, engineers, tests and assembles architectural lighting in Mumbai, for architects, interior designers, distributors and retailers across India.",
};

/**
 * About: the story, how a fitting is made, the five values, vision and mission, where to find
 * Aronix, and the way into the two halves of the range. All in the client's own words.
 */
export default function About() {
  return (
    <>
      <PageStart />
      <main className="relative z-10">
        <Opening
          id={ABOUT.id}
          title={ABOUT.title}
          line={ABOUT.line}
          photo={{ src: "/images/brand/spotlight.webp", at: "50% 100%" }}
          figure
          next={{ href: "#about-story", label: "Our story" }}
        />
        <Story />
        <Making />
        <Values />
        <Direction />
        <Visit />
        <Doors id="about-range" />
      </main>
      <Footer top={ABOUT.id} />
      <EnquiryModal />
    </>
  );
}
