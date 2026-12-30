import type { Metadata } from "next";
import { CHRONO } from "@/content/product-pages";
import { PageStart } from "@/components/pages/PageStart";
import { Opening } from "@/components/pages/PageHero";
import { ProductDetails, ProductEnquiry, ProductIntro, ProductModels, ProductPhotos, ProductRelated } from "@/components/pages/Product";
import { Footer } from "@/components/layout/Footer";
import { EnquiryModal } from "@/components/enquiry/EnquiryModal";

export const metadata: Metadata = {
  title: "Chrono | Aronix",
  description: "Chrono, a small recessed downlight in brass or champagne: 7 to 15 W, medium and wide beams, CRI 90+ / 95+ and DALI control. Made in Mumbai by Aronix.",
};

/** Chrono: the sample product page. The banner, the fitting, photos, its sizes, the enquiry and four more fittings. */
export default function Chrono() {
  return (
    <>
      <PageStart />
      <main className="relative z-10">
        <Opening id={CHRONO.id} title={CHRONO.title} line={CHRONO.line} photo={CHRONO.hero} next={{ href: `#${CHRONO.id}-details`, label: "See the details" }} />
        <ProductIntro product={CHRONO} />
        <ProductDetails product={CHRONO} />
        <ProductPhotos product={CHRONO} />
        <ProductModels product={CHRONO} />
        <ProductEnquiry product={CHRONO} />
        <ProductRelated product={CHRONO} />
      </main>
      <Footer top={CHRONO.id} />
      <EnquiryModal />
    </>
  );
}
