"use client";

import Image from "next/image";
import { useRef } from "react";
import { useReveal } from "@/lib/useReveal";
import { PAGES, pagePath } from "@/content/pages";
import type { RangePage } from "@/content/range";
import { SiteLink } from "@/components/layout/SiteLink";

function Door({ id, photo, sizes, level }: { id: RangePage; photo: "door" | "hero"; sizes: string; level: 2 | 3 }) {
  const page = PAGES[id];
  const Title = level === 2 ? "h2" : "h3";
  return (
    <div className="door">
      <Image src={page[photo].src} alt="" fill quality={90} sizes={sizes} className="door__img" style={{ objectPosition: page[photo].at }} />
      <span className="door__shade" aria-hidden />
      <div className="door__text">
        <Title className="door__title">
          <span className="ln"><span>{page.title}</span></span>
        </Title>
        <div className="pre" data-reveal>
          {/* the button is the link; its area covers the whole photo */}
          <SiteLink href={pagePath(id)} className="door__btn">
            Explore {page.title}
          </SiteLink>
        </div>
      </div>
    </div>
  );
}

/**
 * The homepage's banner (the client, 2026-12-28): two photos side by side,
 * Landscape on the left and Architecture on the right, a title and a button
 * each, into the two pages that hold the range. The Applications page ends on
 * it too, under its own id.
 */
export function Doors({ id = "range" }: { id?: string }) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  return (
    <section ref={root} id={id} aria-labelledby={`${id}-title`} className="doors">
      <h2 id={`${id}-title`} className="sr-only">
        The range: Landscape and Architecture
      </h2>
      <Door id="landscape" photo="door" level={3} sizes="(min-width: 768px) 50vw, 100vw" />
      <Door id="architecture" photo="door" level={3} sizes="(min-width: 768px) 50vw, 100vw" />
    </section>
  );
}

/** The foot of an inner page: the way into the other one, on the photo that opens it. */
export function NextDoor({ id }: { id: RangePage }) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  return (
    <section ref={root} aria-label={`Next: ${PAGES[id].title}`} className="doors doors--one">
      <Door id={id} photo="hero" level={2} sizes="100vw" />
    </section>
  );
}
