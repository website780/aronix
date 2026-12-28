"use client";

import Image from "next/image";
import { useRef } from "react";
import { useReveal } from "@/lib/useReveal";
import type { SitePage } from "@/content/pages";
import type { EnquiryPrefill } from "@/lib/enquire";
import { EnquireButton } from "@/components/enquiry/EnquireButton";

type Props = {
  id: string;
  title: string;
  text: string;
  photo: { src: string; at: string };
  catalogue: EnquiryPrefill;
  project: EnquiryPrefill;
};

/** A catalogue beside one of its own photos (the client, 2026-12-28: a photo, not the cover), and the two ways to go further: ask for it, or for the project. */
export function Band({ id, title, text, photo, catalogue, project }: Props) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  return (
    <section ref={root} aria-labelledby={`${id}-catalogue`} className="cb surface-white">
      <div className="cb-grid mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="cb-photo pre" data-reveal>
          <Image src={photo.src} alt="" fill quality={90} sizes="(min-width: 1400px) 760px, (min-width: 768px) 55vw, 100vw" style={{ objectPosition: photo.at }} />
        </div>
        <div className="cb-text">
          <h2 id={`${id}-catalogue`} className="f-title">
            <span className="ln"><span>{title}</span></span>
          </h2>
          <p className="cb-body pre" data-reveal>
            {text}
          </p>
          <div className="cb-actions pre" data-reveal>
            <EnquireButton className="btn-lamp" prefill={catalogue}>
              Request the catalogue
            </EnquireButton>
            <EnquireButton className="link-arrow" prefill={project}>
              Discuss a project
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </EnquireButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Landscape and Architecture: the catalogue behind the page. */
export function CatalogueBand({ page }: { page: SitePage }) {
  return (
    <Band
      id={page.id}
      title={`The ${page.title} catalogue.`}
      text={page.catalogue.text}
      photo={page.catalogue.photo}
      catalogue={{ topic: `${page.title} catalogue`, catalogues: [page.cat] }}
      project={{ topic: `${page.title} project`, type: page.enquiry }}
    />
  );
}
