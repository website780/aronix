"use client";

import { Fragment, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useReveal } from "@/lib/useReveal";
import { ABOUT } from "@/content/about";
import { EnquireButton } from "@/components/enquiry/EnquireButton";
import { SiteLink } from "@/components/layout/SiteLink";
import { Places, PlacesMap } from "@/components/ui/Places";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const WRAP = "mx-auto max-w-[1400px] px-5 md:px-10";

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/** Where Aronix comes from. The conviction it began with fills with colour, word by word, as the page scrolls past it. */
export function Story() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  useGSAP(
    () => {
      if (still()) return;
      gsap.fromTo(
        ".ab-lead span",
        { opacity: 0.22 },
        { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: ".ab-lead", start: "top 82%", end: "bottom 58%", scrub: 0.4 } },
      );
    },
    { scope: root },
  );
  const { title, lead, body } = ABOUT.story;
  return (
    <section ref={root} id="about-story" aria-labelledby="about-story-title" className="ab surface-paper">
      <div className={`${WRAP} ab-story`}>
        <h2 id="about-story-title" className="f-title">
          <span className="ln"><span>{title}</span></span>
        </h2>
        <div>
          <p className="ab-lead">
            {lead.split(" ").map((word, i) => (
              <Fragment key={i}>
                {i ? " " : null}
                <span>{word}</span>
              </Fragment>
            ))}
          </p>
          <div className="ab-body">
            {body.map((p) => (
              <p key={p} className="pre" data-batch>
                {p}
              </p>
            ))}
          </div>
          <div className="ab-links pre" data-batch>
            <SiteLink href="/landscape" className="link-arrow">
              Landscape lighting <Arrow />
            </SiteLink>
            <SiteLink href="/architecture" className="link-arrow">
              Architecture lighting <Arrow />
            </SiteLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Design, engineer, test, assemble: words only, the user had the drawings taken out. */
export function Making() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  return (
    <section ref={root} aria-labelledby="about-making" className="ab ab-making surface-white">
      <div className={WRAP}>
        <h2 id="about-making" className="f-title">
          <span className="ln"><span>{ABOUT.making.title}</span></span>
        </h2>
        <ol className="ab-steps">
          {ABOUT.making.steps.map((s) => (
            <li key={s.id} className="pre" data-batch>
              <h3 className="fa-title">{s.title}</h3>
              <p className="fa-body">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/**
 * The five values, each under its own spotlight. The lights come on one after
 * the other as the section scrolls in; pointing at one turns the others down.
 */
export function Values() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>(".vl-item", root.current);
      if (still()) return items.forEach((i) => i.classList.add("is-lit"));
      // a row lights up together, a column (phones, tablets) one by one
      ScrollTrigger.batch(items, {
        start: "top 74%",
        once: true,
        onEnter: (row) => row.forEach((i, k) => gsap.delayedCall(0.35 + k * 0.28, () => i.classList.add("is-lit"))),
      });
    },
    { scope: root },
  );
  return (
    <section ref={root} aria-labelledby="about-values" className="vl">
      <div className={WRAP}>
        <h2 id="about-values" className="f-title">
          <span className="ln"><span>{ABOUT.values.title}</span></span>
        </h2>
        <ul className="vl-list">
          {ABOUT.values.items.map((v) => (
            <li key={v.title} className="vl-item">
              <span className="vl-beam" aria-hidden />
              <svg className="vl-lamp" viewBox="0 0 24 40" aria-hidden>
                <path d="M12 0 V10 M6 10 H18 V36 H6 Z" />
                <path className="vl-lens" d="M7 37.5 H17" />
              </svg>
              <div className="vl-text">
                <h3>{v.title}</h3>
                <p>{v.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Vision and mission, side by side. */
export function Direction() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  return (
    <section ref={root} aria-label="Vision and mission" className="ab surface-paper">
      <div className={`${WRAP} ab-direction`}>
        {ABOUT.direction.map((d) => (
          <div key={d.title}>
            <h2 className="f-title">
              <span className="ln"><span>{d.title}</span></span>
            </h2>
            <p className="pre" data-reveal>
              {d.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** One map of Mumbai under the whole section: the words stand on the sea, each address beside its pin. */
export function Visit() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  return (
    <section ref={root} aria-labelledby="about-visit" className="ab vs surface-white">
      <div className={WRAP}>
        <div className="vs-text">
          <h2 id="about-visit" className="f-title">
            <span className="ln"><span>{ABOUT.visit.title}</span></span>
          </h2>
          <p className="vs-lede pre" data-reveal>
            Tell us about the space and what it needs.
          </p>
          <div className="pre" data-reveal>
            <EnquireButton className="btn-lamp">Start a project</EnquireButton>
          </div>
        </div>
        <PlacesMap />
        <Places className="vs-places" />
      </div>
    </section>
  );
}
