"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import { gsap, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { scrollToY } from "@/legacy/home-2026-12-21/lib/scroll";
import { APPLICATIONS } from "@/legacy/home-2026-12-21/content/homepage";
import { INDOOR, OUTDOOR, rangeImage } from "@/legacy/home-2026-12-21/content/range";
import { openEnquiry, type ProjectType } from "@/legacy/home-2026-12-21/lib/enquire";

const FAMILIES = new Map([...INDOOR, ...OUTDOOR].map((r) => [r.id, r]));
const N = APPLICATIONS.length;
// each space opens the enquiry with its project type already chosen
const APP_TYPE: Record<string, ProjectType> = {
  hospitality: "Hospitality",
  retail: "Retail",
  residential: "Residential",
  workplace: "Workplace",
  facade: "Façade and landscape",
};
/** families drawn on a space's card; any more are counted in its header */
const SHOW = 4;
/** timeline units per space: the wipe to space k starts at STEP·k − 1.5 */
const STEP = 2;
const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Applications: five kinds of project, a screen each. The section is five
 * screens tall around a sticky, full-bleed stage. The page scrolls as usual
 * (nothing is pinned or locked); scrolling wipes the next space up over the
 * last, its lights come up as it settles, and its line, its brief and its
 * "specify the look" card change with it. The bar along the foot shows where
 * you are and jumps to any space.
 */
export function Applications() {
  const root = useRef<HTMLElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const shown = useRef(0);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const slides = gsap.utils.toArray<HTMLElement>(".ap-slide", section);
      const imgs = gsap.utils.toArray<HTMLElement>(".ap-img", section);
      const dims = gsap.utils.toArray<HTMLElement>(".ap-dim", section);
      const caps = gsap.utils.toArray<HTMLElement>(".ap-cap", section);
      const fills = gsap.utils.toArray<HTMLElement>(".ap-step__fill", section);
      const calm = still();

      gsap.set(slides.slice(1), { clipPath: "inset(100% 0% 0% 0%)" });
      gsap.set(caps.slice(1), { autoAlpha: 0 });
      gsap.set(fills.slice(1), { scaleX: 0 });
      gsap.set(dims, { opacity: calm ? 0 : 0.8 });

      // the first space is on screen as the section arrives: its lights come
      // up on the way in, then its words rise
      const first = caps[0]?.querySelectorAll(".ap-rise") ?? [];
      if (calm) gsap.set(first, { autoAlpha: 1 });
      else {
        gsap.to(dims[0], {
          opacity: 0,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top 80%",
            end: "top top",
            scrub: true,
          },
        });
        gsap.fromTo(
          first,
          { autoAlpha: 0, y: 40 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 1.2,
            stagger: 0.1,
            ease: "expo.out",
            scrollTrigger: {
              trigger: section,
              start: "top 30%",
              toggleActions: "play none none none",
            },
          },
        );
      }

      // then each next space wipes up over the last while the page scrolls
      const tl = gsap.timeline({
        defaults: { ease: "none", immediateRender: false },
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: calm ? true : 0.6,
          onUpdate: (self) => {
            const t = self.progress * tl.duration();
            const i = gsap.utils.clamp(0, N - 1, Math.floor((t + 1) / STEP));
            if (i !== shown.current) {
              shown.current = i;
              setActive(i);
            }
          },
        },
      });
      for (let k = 1; k < N; k++) {
        const at = STEP * k - 1.5;
        tl.to(
          caps[k - 1],
          { autoAlpha: 0, y: -36, duration: 0.45, ease: "power1.in" },
          at,
        )
          .fromTo(
            slides[k],
            { clipPath: "inset(100% 0% 0% 0%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: 1,
              ease: "power2.inOut",
            },
            at,
          )
          .fromTo(
            fills[k],
            { scaleX: 0 },
            { scaleX: 1, duration: 1, ease: "power2.inOut" },
            at,
          )
          .fromTo(
            caps[k],
            { autoAlpha: 0, y: 40 },
            { autoAlpha: 1, y: 0, duration: 0.55, ease: "power2.out" },
            at + 0.75,
          );
        if (!calm)
          tl.fromTo(
            imgs[k],
            { scale: 1.16 },
            { scale: 1, duration: 1.5, ease: "power2.out" },
            at,
          ).fromTo(
            dims[k],
            { opacity: 0.8 },
            { opacity: 0, duration: 1.1, ease: "power1.inOut" },
            at + 0.55,
          );
      }
      // a short hold on the last space before the section scrolls away
      tl.to({}, { duration: 0.6 }, STEP * (N - 1));
      timeline.current = tl;
    },
    { scope: root },
  );

  /** scroll to the point where space i has settled */
  const jump = (i: number) => {
    const tl = timeline.current;
    const st = tl?.scrollTrigger;
    if (!tl || !st) return;
    const t = i === 0 ? 0 : Math.min(tl.duration(), STEP * i - 1.5 + 1.4);
    scrollToY(st.start + (t / tl.duration()) * (st.end - st.start), 1.4);
  };

  return (
    <section
      ref={root}
      id="applications"
      aria-labelledby="apps-title"
      className="apps"
      style={{ "--n": N } as CSSProperties}
    >
      <h2 id="apps-title" className="sr-only">
        Applications: light for the way a space is used
      </h2>

      <div className="ap-sticky">
        <div className="ap-slides" aria-hidden>
          {APPLICATIONS.map((a, i) => (
            <div key={a.id} className="ap-slide">
              <Image
                src={a.photo}
                alt=""
                fill
                sizes="100vw"
                className="ap-img"
                priority={i === 0}
              />
              <span className="ap-dim" />
            </div>
          ))}
          <span className="ap-shade" />
        </div>

        {APPLICATIONS.map((a) => {
          const fams = a.families
            .map((id) => FAMILIES.get(id))
            .filter((f) => f !== undefined);
          const unit = a.id === "facade" ? "series" : "families";
          return (
            <div key={a.id} className="ap-cap">
              <div className="ap-cap__head ap-rise">
                <p className="ap-cap__tag">{a.name}</p>
                <h3 className="ap-cap__title">{a.quote}</h3>
              </div>

              <div className="ap-cap__side ap-rise">
                <p>{a.body}</p>
                <button type="button" className="link-arrow" data-enquire onClick={() => openEnquiry({ topic: `${a.name} project`, type: APP_TYPE[a.id] })}>
                  Discuss a{" "}
                  {a.id === "facade" ? "landscape" : a.name.toLowerCase()}{" "}
                  project
                  <svg viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </button>
              </div>

              <div className="ap-look ap-rise">
                <div className="ap-look__head">
                  <p>
                    Specify the look
                    <span>
                      {fams.length} {unit}
                    </span>
                  </p>
                  <a href="#range">
                    The range
                    <svg viewBox="0 0 16 16" aria-hidden>
                      <path d="M3 8h10M9 4l4 4-4 4" />
                    </svg>
                  </a>
                </div>
                <ul className="ap-look__list">
                  {fams.slice(0, SHOW).map((f) => (
                    <li key={f.id}>
                      <a href="#range" data-family={f.id} className="ap-fam">
                        <span className="ap-fam__plate">
                          <Image
                            src={rangeImage(f.id)}
                            width={f.img.w}
                            height={f.img.h}
                            alt=""
                            unoptimized
                          />
                        </span>
                        <span className="ap-fam__name">{f.name}</span>
                        <span className="ap-fam__kind">{f.kind}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}

        <div className="ap-steps" role="group" aria-label="Spaces">
          {APPLICATIONS.map((a, i) => (
            <button
              key={a.id}
              type="button"
              className="ap-step"
              aria-current={i === active ? "step" : undefined}
              aria-label={`Go to ${a.name}`}
              onClick={() => jump(i)}
            >
              <span className="ap-step__name">
                <span className="ap-step__long">{a.name}</span>
                <span className="ap-step__short">
                  {a.name.split(" and ")[0]}
                </span>
              </span>
              <span className="ap-step__bar">
                <span className="ap-step__fill" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
