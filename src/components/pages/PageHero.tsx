"use client";

import Image from "next/image";
import { useRef } from "react";
import { useReveal } from "@/lib/useReveal";
import { rangeAnchor } from "@/content/range";
import type { SitePage } from "@/content/pages";
import type { EnquiryPrefill } from "@/lib/enquire";
import { EnquireButton } from "@/components/enquiry/EnquireButton";

type Props = {
  id: string;
  title: string;
  line: string;
  photo: { src: string; at: string };
  /** an upright photo on black: it stands on the right at full height, and the words beside it */
  figure?: boolean;
  /** what "Request the catalogue" asks for; left out, the banner has no such button (Applications and About) */
  catalogue?: EnquiryPrefill;
  /** the way on into the page */
  next: { href: string; label: string };
};

/** The photos are about twice as wide as high and fill the screen's height, so an upright screen shows them far wider than itself: sized by the width alone they came out soft on phones. */
const COVER = "(orientation: portrait) 80vh, (max-aspect-ratio: 19/10) 194vh, 100vw";

/** An inner page's opening: one photo that fills the screen, the page's name, a line, and the way on into the page, beside the catalogue where there is one. */
export function Opening({ id, title, line, photo, figure, catalogue, next }: Props) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  return (
    <section ref={root} id={id} aria-labelledby={`${id}-title`} className={figure ? "pg-hero pg-hero--figure" : "pg-hero"}>
      <Image src={photo.src} alt="" fill preload fetchPriority="high" quality={90} sizes={figure ? "(min-width: 1024px) 88vh, 100vw" : COVER} className="pg-hero__img" style={{ objectPosition: photo.at }} />
      <span className="pg-hero__shade" aria-hidden />
      <div className="pg-hero__text">
        <h1 id={`${id}-title`} className="pg-hero__title">
          <span className="ln"><span>{title}</span></span>
        </h1>
        <div className="pg-hero__more pre" data-reveal>
          <p>{line}</p>
          <div className="pg-hero__actions">
            {catalogue && (
              <EnquireButton className="btn-lamp" prefill={catalogue}>
                Request the catalogue
              </EnquireButton>
            )}
            <a href={next.href} className="link-arrow">
              {next.label}
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M8 3v10M4 9l4 4 4-4" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Landscape and Architecture: their own catalogue, and the range further down. */
export function PageHero({ page }: { page: SitePage }) {
  return (
    <Opening
      id={page.id}
      title={page.title}
      line={page.line}
      photo={page.hero}
      catalogue={{ topic: `${page.title} catalogue`, catalogues: [page.cat] }}
      next={{ href: `#${rangeAnchor(page.id)}`, label: "See the range" }}
    />
  );
}
