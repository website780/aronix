"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useReveal } from "@/lib/useReveal";
import type { ProductPage } from "@/content/product-pages";
import { SiteLink } from "@/components/layout/SiteLink";
import { EnquireButton } from "@/components/enquiry/EnquireButton";

type Props = { product: ProductPage };

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

/** What it is, in two short paragraphs. */
export function ProductIntro({ product }: Props) {
  const root = useRef<HTMLElement>(null);
  useReveal(root, "top 85%");
  return (
    <section ref={root} aria-label={`About ${product.title}`} className="pp-intro surface-white">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        {product.intro.map((text) => (
          <p key={text} className="pre" data-reveal>
            {text}
          </p>
        ))}
      </div>
    </section>
  );
}

/** The fitting itself: its picture in the finish you choose, beside the facts. */
export function ProductDetails({ product }: Props) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  const [on, setOn] = useState(product.finishes[0].id);
  return (
    <section ref={root} id={`${product.id}-details`} aria-labelledby={`${product.id}-details-title`} className="pp-details surface-white">
      <div className="pp-details__grid mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="pp-stage pre" data-reveal>
          {product.finishes.map((f) => (
            <Image
              key={f.id}
              src={f.img.src}
              width={f.img.w}
              height={f.img.h}
              alt={f.id === on ? `${product.title} in ${f.name.toLowerCase()}` : ""}
              aria-hidden={f.id !== on}
              data-on={f.id === on ? "" : undefined}
              loading="eager"
              quality={90}
              sizes="(min-width: 768px) 380px, 60vw"
              className="pp-stage__img"
            />
          ))}
          <div role="group" aria-label="Finish" className="pp-finishes">
            {product.finishes.map((f) => (
              <button key={f.id} type="button" aria-pressed={f.id === on} onClick={() => setOn(f.id)}>
                <span className="pp-chip" style={{ background: f.chip }} aria-hidden />
                {f.name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2 id={`${product.id}-details-title`} className="f-title">
            <span className="ln"><span>The details.</span></span>
          </h2>
          <dl className="pp-specs pre" data-reveal>
            {product.specs.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="pre" data-reveal>
            <EnquireButton className="btn-lamp" prefill={{ topic: product.title }}>
              Enquire now
            </EnquireButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A row of photos, one height, that moves sideways: by swipe, by the arrows, or by the arrow keys. */
export function ProductPhotos({ product }: Props) {
  const root = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  useReveal(root, "top 85%");

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => {
      const start = el.scrollLeft < 8;
      const end = el.scrollLeft > el.scrollWidth - el.clientWidth - 8;
      setEnds((was) => (was.start === start && was.end === end ? was : { start, end }));
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      size.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, []);

  /** to the photo that starts next, on either side of the one now at the left edge */
  const step = (way: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const edge = parseFloat(getComputedStyle(el).paddingLeft);
    const stops = Array.from(el.children, (li) => (li as HTMLElement).offsetLeft - edge);
    const now = el.scrollLeft;
    const to = way > 0 ? stops.find((x) => x > now + 8) : stops.findLast((x) => x < now - 8);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (to !== undefined) el.scrollTo({ left: to, behavior: still ? "auto" : "smooth" });
  };

  return (
    <section ref={root} aria-label={`${product.title} in a room`} className="pp-photos surface-white">
      <ul ref={row} className="pp-row pre" data-reveal tabIndex={0} aria-label="Photos">
        {product.photos.map((p) => (
          <li key={p.src} style={{ aspectRatio: `${p.w} / ${p.h}` }}>
            <Image src={p.src} alt={p.alt} fill quality={90} sizes={`(min-width: 768px) ${Math.round((p.w / p.h) * 560)}px, ${Math.round((p.w / p.h) * 340)}px`} />
          </li>
        ))}
      </ul>
      <div className="pp-arrows pre" data-reveal>
        <button type="button" aria-label="Previous photo" disabled={ends.start} onClick={() => step(-1)}>
          <Arrow />
        </button>
        <button type="button" aria-label="Next photo" disabled={ends.end} onClick={() => step(1)}>
          <Arrow />
        </button>
      </div>
    </section>
  );
}

/** Every version of it, one to a line. */
export function ProductModels({ product }: Props) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  const { title, head, rows } = product.models;
  return (
    <section ref={root} aria-labelledby={`${product.id}-models`} className="pp-models surface-white">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 id={`${product.id}-models`} className="f-title">
          <span className="ln"><span>{title}</span></span>
        </h2>
        <table className="pp-table pre" data-reveal aria-labelledby={`${product.id}-models`}>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, ...rest]) => (
              <tr key={name}>
                <th scope="row">{product.title} {name}</th>
                {rest.map((v, i) => (
                  <td key={head[i + 1]}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** The way on: ask about this fitting, or for the catalogue it is in. */
export function ProductEnquiry({ product }: Props) {
  const root = useRef<HTMLElement>(null);
  useReveal(root, "top 80%");
  return (
    <section ref={root} aria-labelledby={`${product.id}-enquiry`} className="pp-ask surface-paper">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 id={`${product.id}-enquiry`} className="f-title">
          <span className="ln"><span>Interested in {product.title}?</span></span>
        </h2>
        <div className="pp-ask__actions pre" data-reveal>
          <EnquireButton className="btn-lamp" prefill={{ topic: product.title }}>
            Enquire now
          </EnquireButton>
          <EnquireButton className="link-arrow" prefill={{ topic: "Architecture catalogue", catalogues: [product.cat] }}>
            Request the catalogue
            <Arrow />
          </EnquireButton>
        </div>
      </div>
    </section>
  );
}

/** Four more from the same half of the range, and the way to all of it. */
export function ProductRelated({ product }: Props) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  const { title, href, link, items } = product.related;
  return (
    <section ref={root} aria-labelledby={`${product.id}-related`} className="pp-related surface-white">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="pp-related__head">
          <h2 id={`${product.id}-related`} className="f-title">
            <span className="ln"><span>{title}</span></span>
          </h2>
          <span className="pre" data-reveal>
            <SiteLink href={href} className="link-arrow">
              {link}
              <Arrow />
            </SiteLink>
          </span>
        </div>
        <ul className="pp-cards">
          {items.map((p) => (
            <li key={p.name} className="pre" data-batch>
              <div className="pp-card__stage">
                <Image src={p.img.src} width={p.img.w} height={p.img.h} alt="" quality={90} sizes="(min-width: 1024px) 220px, 32vw" />
              </div>
              <h3>{p.name}</h3>
              <p>{p.kind}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
