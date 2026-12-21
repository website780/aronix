"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { FACTS } from "@/legacy/home-2026-12-21/content/range";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Right after the hero: who Aronix is, beside a hotel lounge lit by Aronix
 * Drum fittings (Indoor catalogue p. 184), with four figures set like a
 * datasheet. A paper section; the photo uncovers once and then drifts a
 * little as the page scrolls (no pinning).
 */
export function BrandIntro() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const nums = gsap.utils.toArray<HTMLElement>("[data-count]", section);
      if (still()) {
        gsap.set(".intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".i-reveal, .i-spec", { autoAlpha: 1 });
        gsap.set(".i-figure", { clipPath: "inset(0% 0% 0% 0%)" });
        return;
      }
      ScrollTrigger.create({
        trigger: section,
        start: "top 70%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".i-figure", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut" });
          gsap.fromTo(".i-photo img", { scale: 1.18 }, { scale: 1, duration: 2.2, ease: "expo.out" });
          gsap.fromTo(".intro .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.2, stagger: 0.08, ease: "expo.out", delay: 0.3 });
          gsap.fromTo(".i-reveal", { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out", delay: 0.5 });
        },
      });
      // the photo drifts inside its frame while the section crosses the screen
      gsap.fromTo(".i-photo", { yPercent: -4 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true } });
      ScrollTrigger.create({
        trigger: ".i-specs",
        start: "top 88%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".i-spec", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: "expo.out" });
          nums.forEach((el) => {
            const to = Number(el.dataset.count);
            const o = { v: 0 };
            gsap.to(o, { v: to, duration: 1.6, ease: "power3.out", onUpdate: () => (el.textContent = String(Math.round(o.v))) });
          });
        },
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="about" aria-labelledby="intro-title" className="intro surface-paper">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="i-layout">
          <figure className="i-figure">
            <div className="i-photo">
              <Image
                src="/images/brand/lobby-drum.webp"
                alt="A hotel lounge lit by Aronix Drum fittings, with bronze screens and warm light along the walls"
                fill
                quality={90}
                /* the frame is tall and the photo near square, so cover fills it by height:
                   it shows about 1.8 × the frame's width on desktop */
                sizes="(min-width: 1024px) 72vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="i-tagline">Designed for architects. Tuned for humans.</figcaption>
          </figure>

          <div className="i-text">
            <div>
              <h2 id="intro-title" className="i-title">
                <span className="ln"><span>Fittings you barely see.</span></span>
                <span className="ln"><span>Light you remember.</span></span>
              </h2>
              <p className="i-lead i-reveal pre">
                We design luminaires for spaces that breathe. Not louder, not brighter, more intentional.
              </p>
              <p className="i-body i-reveal pre">
                Aronix designs and makes architectural LED luminaires in Mumbai, for architects, interior designers and
                lighting consultants. Architectural form and uncompromising performance: the details disappear, the
                comfort remains.
              </p>
              <div className="i-reveal pre i-links">
                <a href="#why" className="link-arrow">
                  Why Aronix
                  <svg viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </a>
                <a href="#range" className="link-arrow">
                  See the range
                  <svg viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </a>
              </div>
            </div>

            <dl className="i-specs" aria-label="Aronix in figures">
              {FACTS.map((f) => (
                <div key={f.title} className="i-spec pre">
                  <dt className="i-spec__title">{f.title}</dt>
                  <dd className="i-spec__value">
                    {f.value !== null ? <span data-count={f.value}>{f.value}</span> : f.text}
                    {"unit" in f ? <span className="i-spec__unit">{f.unit}</span> : null}
                  </dd>
                  <dd className="i-spec__note">{f.note}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
