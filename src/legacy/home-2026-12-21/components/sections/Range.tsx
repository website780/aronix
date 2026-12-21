"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/legacy/home-2026-12-21/lib/gsap";
import { useReveal } from "@/legacy/home-2026-12-21/lib/useReveal";
import { INDOOR, OUTDOOR, rangeImage, type RangeItem } from "@/legacy/home-2026-12-21/content/range";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TABS = [
  { id: "indoor", label: "Indoor", catalogue: "Indoor catalogue", items: INDOOR },
  { id: "outdoor", label: "Outdoor", catalogue: "Outdoor catalogue", items: OUTDOOR },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** Product cut-outs are small; show each near its own size within the plate. */
const fit = ({ w, h }: RangeItem["img"]) => {
  const s = Math.min(1.15, 190 / h, 250 / w);
  return { width: Math.round(w * s), height: Math.round(h * s) };
};

/**
 * The range as catalogue plates: every family (or series) of the open
 * catalogue on one hairline grid, each with what it is, where it sits in the
 * catalogue, and a line of description. A short row is finished with a
 * catalogue request instead of an empty cell.
 */
export function Range() {
  const root = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<TabId>("indoor");
  const current = TABS.find((t) => t.id === tab)!;
  useReveal(root);

  // switching tabs: the new plates come in together (they are already on screen)
  const switched = useRef(false);
  useLayoutEffect(() => {
    if (!switched.current) return;
    const plates = root.current?.querySelectorAll(".rp-cell");
    if (!plates?.length) return;
    const tw = still()
      ? gsap.set(plates, { autoAlpha: 1 })
      : gsap.fromTo(
          plates,
          { autoAlpha: 0, y: 16 },
          { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.045, ease: "expo.out" },
        );
    ScrollTrigger.refresh();
    return () => {
      tw.kill();
    };
  }, [tab]);
  const choose = (id: TabId) => {
    if (id === tab) return;
    switched.current = true;
    setTab(id);
  };

  // header and footer links marked data-range="indoor|outdoor" open that tab as they scroll here
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[data-range]");
      const id = link?.getAttribute("data-range");
      if (id !== "indoor" && id !== "outdoor") return;
      setTab((prev) => {
        if (prev !== id) switched.current = true;
        return id;
      });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <section ref={root} id="range" aria-labelledby="range-title" className="collections surface-white">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="rg-head">
          <h2 id="range-title" className="rg-title">
            <span className="ln"><span>One maker,</span></span>
            <span className="ln"><span className="text-fg/45">indoors and out.</span></span>
          </h2>
          <p className="rg-lede pre" data-reveal>
            Eight indoor families and seven outdoor series, from the 2026 catalogues. Open one to see its luminaires and
            datasheets.
          </p>
        </div>

        <div className="rg-bar pre" data-reveal>
          <div role="tablist" aria-label="Range" className="rg-tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`range-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="range-panel"
                className="rg-tab"
                onClick={() => choose(t.id)}
              >
                {t.label}
                <span className="rg-tab__n">{t.items.length}</span>
              </button>
            ))}
          </div>
          <a href="#luminaires" className="link-arrow">
            Find a luminaire
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </a>
        </div>

        <ul id="range-panel" role="tabpanel" aria-labelledby={`range-tab-${tab}`} className="rp-grid">
          {current.items.map((it) => (
            <li key={it.id} className="rp-cell pre" data-batch>
              <a href={it.href} className="rp-plate">
                <span className="rp-top">
                  <span className="rp-kind">{it.kind}</span>
                  <span className="rp-pages" aria-label={`${current.catalogue}, pages ${it.pages}`}>
                    pp. {it.pages}
                  </span>
                </span>
                <span className="rp-stage" aria-hidden>
                  <Image src={rangeImage(it.id)} {...fit(it.img)} alt="" unoptimized className="rp-img" />
                </span>
                <span className="rp-foot">
                  <span className={tab === "outdoor" ? "rp-name rp-name--series" : "rp-name"}>
                    {it.name}
                    <svg className="rp-go" viewBox="0 0 16 16" aria-hidden>
                      <path d="M3 8h10M9 4l4 4-4 4" />
                    </svg>
                  </span>
                  <span className="rp-line">{it.line}</span>
                </span>
              </a>
            </li>
          ))}
          {current.items.length % 4 ? (
            <li key={`${tab}-ask`} className="rp-cell rp-cell--ask pre" data-batch>
              <a href="#contact" className="rp-ask">
                <span className="rp-ask__title">The full {current.label.toLowerCase()} catalogue</span>
                <span className="rp-ask__body">
                  Every luminaire with its dimensions, wattages and beam angles. Ask and we&rsquo;ll send it.
                </span>
                <span className="rp-ask__cta">
                  Request it
                  <svg viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </span>
              </a>
            </li>
          ) : null}
        </ul>
      </div>
    </section>
  );
}
