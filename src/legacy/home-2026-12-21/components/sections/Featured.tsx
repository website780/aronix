"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { useReveal } from "@/legacy/home-2026-12-21/lib/useReveal";
import { PRODUCTS, productDatasheet } from "@/legacy/home-2026-12-21/content/catalogue";
import { FEATURED, FEATURED_SPECS } from "@/legacy/home-2026-12-21/content/featured";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const product = PRODUCTS.find((p) => p.id === FEATURED.productId)!;
const specs = FEATURED_SPECS.map((label) => product.specs.find(([k]) => k === label)).filter(
  (s): s is [string, string] => !!s,
);

/** px per mm in the size drawings, shared so the three sizes compare */
const MM = 1.45;

/** A section through one size: the body above the ceiling, the trim below it, its light. */
function SizeDrawing({ cutout, outer, height }: { cutout: number; outer: number; height: number }) {
  const cx = 90;
  const ceil = 172;
  const bw = cutout * 0.86 * MM;
  const bh = height * MM;
  const ow = outer * MM;
  const fins = Array.from({ length: 5 }, (_, i) => cx - bw / 2 + (bw / 6) * (i + 1));
  return (
    <svg viewBox="0 0 180 210" className="fc-size__svg" aria-hidden>
      <polygon
        points={`${cx - cutout * 0.32 * MM},${ceil + 4} ${cx + cutout * 0.32 * MM},${ceil + 4} ${cx + cutout * 0.62 * MM},210 ${cx - cutout * 0.62 * MM},210`}
        className="fc-size__beam"
      />
      <path d={`M0 ${ceil}H${cx - ow / 2}M${cx + ow / 2} ${ceil}H180`} className="fc-size__ceil" />
      <rect x={cx - bw / 2} y={ceil - bh} width={bw} height={bh} />
      {fins.map((x) => (
        <path key={x} d={`M${x} ${ceil - bh}V${ceil - bh * 0.42}`} />
      ))}
      <rect x={cx - ow / 2} y={ceil} width={ow} height={4} className="fc-size__trim" />
    </svg>
  );
}

/**
 * Featured collection (paper, between the villa and the applications): one
 * family set out like a launch. Pinnacle COB, the Hotel series downlight: a
 * large still with its datasheet figures, two details (installed, and taken
 * apart), then its three sizes drawn to scale and its finishes.
 */
export function Featured() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  // the plates uncover from below and the stills settle as they come in
  useGSAP(
    () => {
      const plates = gsap.utils.toArray<HTMLElement>(".fc-plate", root.current);
      if (still()) return;
      plates.forEach((plate) => {
        const img = plate.querySelector("img");
        gsap.fromTo(
          plate,
          { clipPath: "inset(18% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: plate, start: "top 88%", once: true } },
        );
        if (img)
          gsap.fromTo(
            img,
            { scale: 1.08 },
            { scale: 1, duration: 1.8, ease: "expo.out", scrollTrigger: { trigger: plate, start: "top 88%", once: true } },
          );
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="featured" aria-labelledby="featured-title" className="featured surface-paper">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="fc-head">
          <h2 id="featured-title" className="fc-title">
            <span className="ln"><span>Pinnacle COB.</span></span>
            <span className="ln"><span className="text-fg/45">Made for the hotel ceiling.</span></span>
          </h2>
          <div>
            <p className="fc-lede pre" data-reveal>
              The downlight of our Hotel series: a deep-set, colour-true source behind a slim trim, in three sizes from a
              55&nbsp;mm cut-out, and trimless for plastered ceilings.
            </p>
            <div className="fc-links pre" data-reveal>
              <a
                href={productDatasheet(product.id)}
                target="_blank"
                rel="noopener"
                className="link-arrow"
                aria-label={`${product.name} datasheet, PDF, ${product.datasheet.kb} KB`}
              >
                Datasheet
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M8 2.5v8M4.5 7.5L8 11l3.5-3.5M3 13.5h10" />
                </svg>
              </a>
              <a href="#range" data-family={FEATURED.family} className="link-arrow">
                The COB range
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="fc-hero">
          <figure className="fc-plate fc-plate--hero">
            <Image
              src={FEATURED.hero.src}
              width={FEATURED.hero.w}
              height={FEATURED.hero.h}
              alt={FEATURED.hero.alt}
              sizes="(min-width: 1024px) 62vw, 100vw"
              unoptimized
            />
          </figure>
          <div className="fc-sheet pre" data-reveal>
            <dl className="fc-specs" aria-label={`${product.name} specifications`}>
              {specs.map(([k, v]) => (
                <div key={k} className="fc-spec">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="fc-source">
              {product.source.catalogue} catalogue, pp. {product.source.pages}
            </p>
            <a href="#contact" className="btn-lamp fc-enquire">
              Enquire about Pinnacle
            </a>
          </div>
        </div>

        <div className="fc-pair">
          {FEATURED.details.map((d) => (
            <figure key={d.id} className={`fc-detail fc-detail--${d.id}`}>
              <div className="fc-plate">
                <Image src={d.src} width={d.w} height={d.h} alt={d.alt} sizes="(min-width: 768px) 50vw, 100vw" unoptimized />
              </div>
              <figcaption className="fc-cap pre" data-batch>
                <h3>{d.title}</h3>
                <p>{d.body}</p>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="fc-more">
          <div className="fc-block pre" data-batch>
            <h3 className="fc-block__title">Three sizes</h3>
            <ul className="fc-sizes">
              {FEATURED.sizes.map((s) => (
                <li key={s.watts} className="fc-size">
                  <SizeDrawing cutout={s.cutout} outer={s.outer} height={s.height} />
                  <p className="fc-size__w">{s.watts}</p>
                  <p className="fc-size__d">
                    <span>Ø {s.cutout} mm cut-out</span>
                    <span>{s.height} mm deep</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div className="fc-block pre" data-batch>
            <h3 className="fc-block__title">Finishes</h3>
            <ul className="fc-finishes">
              {FEATURED.finishes.map((f) => (
                <li key={f.id}>
                  <div className="fc-swatch">
                    <Image src={f.src} width={900} height={900} alt={`${f.body} trim with a ${f.reflector.toLowerCase()} reflector`} sizes="200px" unoptimized />
                  </div>
                  <p className="fc-finish">
                    {f.body} body
                    <span>{f.reflector} reflector</span>
                  </p>
                </li>
              ))}
            </ul>
            <p className="fc-note">
              Also with a white reflector. A honeycomb louver and an elliptical lens are available, and the trim adjusts.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
