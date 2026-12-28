import type { Metadata } from "next";
import { SPACES_PAGE } from "@/content/spaces";
import { PageStart } from "@/components/pages/PageStart";
import { Opening } from "@/components/pages/PageHero";
import { Spaces } from "@/components/pages/Spaces";
import { Band } from "@/components/pages/CatalogueBand";
import { Doors } from "@/components/pages/Doors";
import { Footer } from "@/components/layout/Footer";
import { EnquiryModal } from "@/components/enquiry/EnquiryModal";
import type { EnquiryPrefill } from "@/lib/enquire";

const page = SPACES_PAGE;
const BOTH = { topic: "Landscape and Architecture catalogues", catalogues: ["outdoor", "indoor"] } satisfies EnquiryPrefill;

export const metadata: Metadata = {
  title: "Applications | Aronix",
  description: "Lighting for hospitality, retail, residential, workplace, façade and landscape projects. Designed and made in Mumbai.",
};

/**
 * Applications: the five kinds of space in the client's words, the catalogue, and the way into the
 * two halves of the range.
 */
export default function Applications() {
  return (
    <>
      <PageStart />
      <main className="relative z-10">
        <Opening id={page.id} title={page.title} line={page.line} photo={page.hero} next={{ href: "#spaces", label: "See the spaces" }} />
        <Spaces />
        <Band id={page.id} title="The Aronix catalogue." text={page.catalogue.text} photo={page.catalogue.photo} catalogue={BOTH} project={{}} />
        <Doors id="applications-range" />
      </main>
      <Footer top={page.id} />
      <EnquiryModal />
    </>
  );
}
