"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { SiteLink } from "@/components/layout/SiteLink";
import { PAGES } from "@/content/pages";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** the two halves of the range, each on its own page */
const SIDES = [
  {
    href: "/landscape",
    title: "Landscape",
    body: PAGES.landscape.line,
  },
  {
    href: "/architecture",
    title: "Architecture",
    body: PAGES.architecture.line,
  },
] as const;

/**
 * The words are the client's approved copy ("Website Copywriting", 2026-12-28,
 * p. 6; the headline's last word in italics, as in their preview).
 *
 * Who Aronix is, beside a single figure in a pool of warm light, with the
 * two halves of the range under it: landscape (outdoor) and architecture
 * (indoor). A paper section; the photo uncovers once and then drifts a
 * little as the page scrolls (no pinning).
 */
export function BrandIntro() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      if (still()) {
        gsap.set(".intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".i-reveal, .i-col", { autoAlpha: 1 });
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
        trigger: ".i-split",
        start: "top 88%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".i-col", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.1, ease: "expo.out" });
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
                src="/images/brand/spotlight.webp"
                alt="A woman on a dark stage, standing in a single pool of warm light and reaching up into the beam"
                fill
                quality={90}
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption className="i-tagline">Defined by design. Refined by engineering.</figcaption>
          </figure>

          <div className="i-text">
            <div>
              <h2 id="intro-title" className="i-title">
                <span className="ln"><span>The art and science of <em>light.</em></span></span>
              </h2>
              <p className="i-lead i-reveal pre">Precision in every detail.</p>
              <p className="i-body i-reveal pre">
                Aronix brings together optical engineering, industrial design and manufacturing expertise to create
                architectural lighting systems.
              </p>
              <p className="i-body i-reveal pre">
                Every luminaire is developed with careful attention to light distribution, materiality and integration
                within architecture.
              </p>
              <div className="i-reveal pre i-links">
                <a href="#why" className="link-arrow">
                  Our approach
                  <svg viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </a>
                <SiteLink href="/about" className="link-arrow">
                  About Aronix
                  <svg viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </SiteLink>
              </div>
            </div>

            <div className="i-split">
              {SIDES.map((c) => (
                <div key={c.href} className="i-col pre">
                  <h3 className="i-col__title">{c.title}</h3>
                  <p className="i-col__body">{c.body}</p>
                  <SiteLink href={c.href} aria-label={`View collection: ${c.title}`} className="link-arrow">
                    View collection
                    <svg viewBox="0 0 16 16" aria-hidden>
                      <path d="M3 8h10M9 4l4 4-4 4" />
                    </svg>
                  </SiteLink>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
