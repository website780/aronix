"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useReveal } from "@/lib/useReveal";
import { kindPhoto, type SitePage } from "@/content/pages";
import { SiteLink } from "@/components/layout/SiteLink";

/**
 * The kinds of light, by where they work: a list of names beside one large
 * photo. Pointing at a name (or tabbing to it) shows its scene; choosing it
 * opens that kind in the range below. On phones and tablets the same items are
 * a row of photo cards that swipes sideways.
 */
export function Kinds({ page }: { page: SitePage }) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  const [on, setOn] = useState(0);
  const items = page.kinds.items;
  return (
    <section ref={root} id={`${page.id}-kinds`} aria-labelledby={`${page.id}-kinds-title`} className="kd surface-paper">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 id={`${page.id}-kinds-title`} className="f-title">
          <span className="ln"><span>{page.kinds.title}</span></span>
        </h2>
      </div>
      <ul className="kd-list pre" data-reveal>
        {items.map((r, i) => (
          <li key={r.id} className="kd-item" data-on={i === on ? "" : undefined}>
            <SiteLink href={r.href} data-family={r.id} className="kd-link" onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)} onFocus={() => setOn(i)}>
              <span className="kd-photo">
                <Image src={kindPhoto(r)} alt="" fill sizes="(min-width: 1024px) 55vw, (min-width: 640px) 45vw, 80vw" quality={90} />
              </span>
              <span className="kd-name">{r.name}</span>
              <span className="kd-place">{r.place}</span>
              <span className="kd-line">{r.tagline ?? r.line}</span>
            </SiteLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
