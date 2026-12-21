"use client";

import { useRef, type CSSProperties } from "react";
import { ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { useReveal } from "@/legacy/home-2026-12-21/lib/useReveal";
import { PROMISES, WAYS } from "@/legacy/home-2026-12-21/content/homepage";

/** how bright a pictogram's light is once on */
const o = (v: number) => ({ "--o": v }) as CSSProperties;

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Why Aronix: the catalogue's three promises as wide rows, each with a line
 * pictogram of what it means in light, then four figures from the range on a
 * flat ink band. The light in each pictogram comes on as its row scrolls in.
 */
export function Why() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const icons = section.querySelectorAll<SVGElement>(".w-ico");
      if (still()) {
        icons.forEach((i) => i.classList.add("is-on"));
        return;
      }
      icons.forEach((icon) =>
        ScrollTrigger.create({
          trigger: icon,
          start: "top 82%",
          once: true,
          onEnter: () => window.setTimeout(() => icon.classList.add("is-on"), 350),
        }),
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} id="why" aria-labelledby="why-title" className="why surface-paper">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="w-head">
          <h2 id="why-title" className="w-title">
            <span className="ln"><span>Three promises,</span></span>
            <span className="ln"><span>in every fitting.</span></span>
          </h2>
          <p className="w-lede pre" data-reveal>
            Before the spec sheet, these decide whether a luminaire belongs in a project. The best lighting is the one
            you trust and forget.
          </p>
        </div>

        <ul className="w-rows">
          {PROMISES.map((p) => (
            <li key={p.id} className="w-row pre" data-batch>
              <Pictogram id={p.id} />
              <h3 className="w-row__title">{p.title}</h3>
              <p className="w-row__body">{p.body}</p>
            </li>
          ))}
        </ul>

        <ul className="w-band" aria-label="What the range covers">
          {WAYS.map((w) => (
            <li key={w.id} className="w-cap pre" data-batch>
              <Pictogram id={w.id} />
              <p className="w-cap__num">{w.figure}</p>
              <h3 className="w-cap__title">{w.title}</h3>
              <p className="w-cap__body">{w.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

type Id = (typeof PROMISES)[number]["id"] | (typeof WAYS)[number]["id"];

/**
 * Hairline pictograms, drawn like the finder's mounting tiles: the fitting and
 * room in line, the light (`.lt`) as a warm fill that switches on.
 */
function Pictogram({ id }: { id: Id }) {
  switch (id) {
    // a narrow beam with a hard edge: light lands where it is meant to
    case "optics":
      return (
        <svg className="w-ico" viewBox="0 0 96 72" aria-hidden>
          <path className="lt" d="M45 12 H51 L58 60 H38 Z" />
          <path className="lt-edge" d="M45 12 L38 60 M51 12 L58 60 M38 60 H58" />
          <path d="M8 12 H88 M8 60 H88" />
          <rect x="43" y="6" width="10" height="6" />
        </svg>
      );
    // a deep recess: the eye sits outside the cut-off and never sees the source
    case "comfort":
      return (
        <svg className="w-ico" viewBox="0 0 96 72" aria-hidden>
          <path className="lt" d="M43 16 H53 L68 60 H28 Z" style={o(0.3)} />
          <path d="M8 16 H40 M56 16 H88 M8 60 H88" />
          <path d="M40 16 L42 4 H54 L56 16" />
          <path className="lt-edge" d="M48 5 L30 60" strokeDasharray="2 3" />
          <path d="M13 44 L36 24" strokeDasharray="1.5 3" />
          <circle cx="12" cy="45" r="2" className="dot" />
        </svg>
      );
    // two fittings, years apart, giving the same light
    case "stability":
      return (
        <svg className="w-ico" viewBox="0 0 96 72" aria-hidden>
          <path className="lt" d="M26 12 H32 L40 60 H18 Z M64 12 H70 L78 60 H56 Z" />
          <path d="M8 12 H88 M8 60 H88" />
          <rect x="24" y="7" width="10" height="5" />
          <rect x="62" y="7" width="10" height="5" />
          <path d="M44 36 H52 M44 40 H52" />
        </svg>
      );
    // four material samples, true under high CRI
    case "colour":
      return (
        <svg className="w-ico w-ico--sm" viewBox="0 0 64 48" aria-hidden>
          <rect x="6" y="17" width="11" height="14" style={{ fill: "#b8ad9c", stroke: "none" }} />
          <rect x="20" y="17" width="11" height="14" style={{ fill: "#9a643c", stroke: "none" }} />
          <rect x="34" y="17" width="11" height="14" style={{ fill: "#922a3a", stroke: "none" }} />
          <rect x="48" y="17" width="11" height="14" style={{ fill: "#d0967a", stroke: "none" }} />
        </svg>
      );
    // narrow, medium and wide
    case "beam":
      return (
        <svg className="w-ico w-ico--sm" viewBox="0 0 64 48" aria-hidden>
          <path className="lt" d="M11 8 H13 L15 40 H9 Z M31 8 H33 L39 40 H25 Z M51 8 H53 L63 40 H41 Z" />
          <path d="M2 8 H62" />
        </svg>
      );
    // one bus, three fittings, three scenes
    case "control":
      return (
        <svg className="w-ico w-ico--sm" viewBox="0 0 64 48" aria-hidden>
          <path className="lt" d="M11 18 H17 L21 42 H7 Z" style={o(0.14)} />
          <path className="lt" d="M29 18 H35 L39 42 H25 Z" style={o(0.3)} />
          <path className="lt" d="M47 18 H53 L57 42 H43 Z" style={o(0.55)} />
          <path d="M4 8 H60 M14 8 V14 M32 8 V14 M50 8 V14" />
          <rect x="10" y="14" width="8" height="4" />
          <rect x="28" y="14" width="8" height="4" />
          <rect x="46" y="14" width="8" height="4" />
        </svg>
      );
    // a curve and a honeycomb, cut to the room
    case "custom":
      return (
        <svg className="w-ico w-ico--sm" viewBox="0 0 64 48" aria-hidden>
          <path className="lt-line" d="M4 34 C12 10 24 38 32 22 S42 12 40 30" />
          <path d="M52 18 L58 21.5 V28.5 L52 32 L46 28.5 V21.5 Z" />
        </svg>
      );
  }
}
