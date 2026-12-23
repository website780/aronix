"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { gsap, Flip, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-09/lib/gsap";
import {
  APPLICATIONS,
  MOUNTINGS,
  PRODUCTS,
  productDatasheet,
  productImage,
  type Application,
  type Mounting,
  type Product,
} from "@/legacy/home-2026-12-09/content/catalogue";
import { MountIcon } from "./MountIcon";
import { SpecSheet } from "./SpecSheet";

type Filter = { m: Mounting | "all"; a: Application | "all" };

const matches = (p: Product, f: Filter) =>
  (f.m === "all" || p.mounting === f.m) && (f.a === "all" || p.applications.includes(f.a));
const count = (f: Filter) => PRODUCTS.filter((p) => matches(p, f)).length;
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** cards per page in a long list (in practice the All view); Load more adds the next page */
const PAGE = 8;

/**
 * Chapter 04: find the right luminaire. A normal section (no pinning): filter
 * by mounting and by space, every card lights up on hover, opens a spec sheet
 * and links its PDF datasheet.
 */
export function Finder() {
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const flight = useRef<gsap.core.Timeline | null>(null);
  const gridHeight = useRef(0);
  const reveal = useRef<{ from: number; focus: boolean } | null>(null);
  /** cards still rising in (scroll-in and Load more); a flight finishes them first */
  const rising = useRef<gsap.core.Tween[]>([]);
  const [filter, setFilter] = useState<Filter>({ m: "all", a: "all" });
  const [limit, setLimit] = useState(PAGE);
  const [activeId, setActiveId] = useState<string | null>(null);

  const shown = PRODUCTS.filter((p) => matches(p, filter));
  const visibleIds = new Set(shown.slice(0, limit).map((p) => p.id));
  const remaining = shown.length - visibleIds.size;
  const filtered = filter.m !== "all" || filter.a !== "all";

  const choose = (next: Partial<Filter>) => {
    let f: Filter = { ...filter, ...next };
    // never leave an empty grid: if the pair has nothing, drop the other filter
    if (count(f) === 0) f = "m" in next ? { m: f.m, a: "all" } : { m: "all", a: f.a };
    if (f.m === filter.m && f.a === filter.a) return;

    const cards = grid.current?.querySelectorAll<HTMLElement>(".f-card");
    if (cards?.length && !still()) {
      // land a flight still in the air before measuring the next one
      flight.current?.progress(1);
      // every card is set at rest first: cards still rising in (scroll reveal or
      // Load more) so no other tween fights the flight, and hidden cards too,
      // because Flip restores each card's inline opacity when it lands; a card
      // that was never shown would fall back to .pre (opacity 0) and vanish
      // (staggered tweens ignore killTweensOf with a property list, so each one
      // is finished outright; left running it would write a stale x back)
      rising.current.forEach((t) => t.progress(1).kill());
      rising.current = [];
      const all = [...cards];
      all.forEach((c) => (c.dataset.shown = "1"));
      gsap.set(all, { autoAlpha: 1, y: 0 });
      flipState.current = Flip.getState(cards);
      gridHeight.current = grid.current?.offsetHeight ?? 0;
    }
    setFilter(f);
    setLimit(PAGE);
  };

  /** the next page is appended after the last card, so nothing has to move */
  const loadMore = (byKeyboard: boolean) => {
    flight.current?.progress(1);
    reveal.current = { from: limit, focus: byKeyboard };
    setLimit((l) => l + PAGE);
  };

  // filter change: fly the grid from its old layout to the new one
  useLayoutEffect(() => {
    const state = flipState.current;
    const list = grid.current;
    if (!state || !list) return;
    flipState.current = null;
    const to = list.offsetHeight;
    // Flip measures where every card lands right here, so the grid must still
    // be at its natural height: a held height squeezes the rows and the cards
    // would fly to squashed, overlapping spots
    const tl = Flip.from(state, {
      targets: list.querySelectorAll(".f-card"),
      duration: 0.75,
      ease: "expo.out",
      absolute: true,
      // new cards fade in once the moving ones have mostly cleared their spots.
      // Only opacity and scale: Flip places them with x/y, so y is not touched
      onEnter: (els) => {
        els.forEach((c) => ((c as HTMLElement).dataset.shown = "1"));
        return gsap.fromTo(
          els,
          { autoAlpha: 0, scale: 0.94 },
          { autoAlpha: 1, scale: 1, duration: 0.6, delay: 0.18, stagger: 0.04, ease: "expo.out" },
        );
      },
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.94, duration: 0.3, ease: "power2.in" }),
      // the grid's height is released only once every card has landed
      onComplete: () => {
        gsap.set(list, { clearProps: "height" });
        ScrollTrigger.refresh();
      },
    });
    // the cards now fly absolutely positioned, so the grid holds its old height
    // and eases to the new one; otherwise the next section would slide over them
    gsap.set(list, { height: gridHeight.current });
    tl.to(list, { height: to, duration: 0.75, ease: "expo.out" }, 0);
    flight.current = tl;
  }, [filter]);

  // Load more: the new page rises in below the cards already on screen
  useLayoutEffect(() => {
    const r = reveal.current;
    const list = grid.current;
    if (!r || !list) return;
    reveal.current = null;
    const fresh = shown
      .slice(r.from, limit)
      .map((p) => list.querySelector<HTMLElement>(`[data-flip-id="${p.id}"]`))
      .filter((c): c is HTMLElement => !!c);
    fresh.forEach((c) => (c.dataset.shown = "1"));
    // visible from the first frame (only opacity fades), so focus can land on them
    gsap.set(fresh, { visibility: "visible" });
    if (still()) gsap.set(fresh, { opacity: 1, y: 0 });
    else
      rising.current.push(
        gsap.fromTo(fresh, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 1, stagger: 0.06, ease: "expo.out" }),
      );
    // keyboard users land on the first new card instead of losing their place
    if (r.focus) fresh[0]?.querySelector<HTMLElement>(".f-card__open")?.focus({ preventScroll: true });
    ScrollTrigger.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs only when the page grows
  }, [limit]);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const cards = gsap.utils.toArray<HTMLElement>(".f-card", section);

      if (still()) {
        gsap.set(".f-intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".f-reveal", { autoAlpha: 1 });
        cards.forEach((c) => (c.dataset.shown = "1"));
        gsap.set(cards, { autoAlpha: 1 });
        return;
      }

      ScrollTrigger.create({
        trigger: section,
        start: "top 68%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".f-intro .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" });
          gsap.fromTo(".f-reveal", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out", delay: 0.25 });
        },
      });

      ScrollTrigger.batch(cards, {
        start: "top 92%",
        once: true,
        onEnter: (batch) => {
          // cards beyond the first page wait for Load more, which animates them in
          const fresh = (batch as HTMLElement[]).filter((c) => !c.dataset.shown && !("out" in c.dataset));
          fresh.forEach((c) => (c.dataset.shown = "1"));
          rising.current.push(
            gsap.fromTo(fresh, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.07, ease: "expo.out" }),
          );
        },
      });
    },
    { scope: root },
  );

  const activeIndex = shown.findIndex((p) => p.id === activeId);
  const active = activeIndex >= 0 ? shown[activeIndex] : null;
  const step = (dir: -1 | 1) => {
    if (activeIndex < 0) return;
    setActiveId(shown[(activeIndex + dir + shown.length) % shown.length].id);
  };

  return (
    <section ref={root} id="luminaires" aria-labelledby="finder-title" className="finder">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="f-head">
          <div className="f-intro">
            <h2 id="finder-title" className="display text-[clamp(2.4rem,4.8vw,4.6rem)]">
              <span className="ln"><span>Find the right</span></span>
              <span className="ln"><span className="text-bone/55">luminaire.</span></span>
            </h2>
          </div>
          <p className="f-reveal f-lede pre text-[15px] font-light leading-relaxed text-bone/70">
            {PRODUCTS.length} families from the October 2026 catalogues. Narrow them by how they mount and the kind of
            space, open any card for its specifications, and take the PDF datasheet with you.
          </p>
        </div>

        <div className="f-reveal pre f-filters">
          <div role="radiogroup" aria-label="Mounting" className="f-mounts">
            {[{ id: "all" as const, label: "All", hint: "Every mounting" }, ...MOUNTINGS].map((m) => {
              const n = count({ m: m.id, a: filter.a });
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={filter.m === m.id}
                  className="f-mount"
                  data-empty={n === 0 ? "" : undefined}
                  title={m.hint}
                  onClick={() => choose({ m: m.id })}
                >
                  <MountIcon id={m.id} />
                  <span className="f-mount__label">{m.label}</span>
                  <span className="f-mount__n">{n}</span>
                </button>
              );
            })}
          </div>

          <div className="f-apps">
            <span className="eyebrow !text-[10px]">Space</span>
            <div role="radiogroup" aria-label="Kind of space" className="flex flex-wrap gap-2">
              {[{ id: "all" as const, label: "Any" }, ...APPLICATIONS].map((a) => {
                const n = count({ m: filter.m, a: a.id });
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={filter.a === a.id}
                    className="chip f-chip"
                    data-empty={n === 0 ? "" : undefined}
                    onClick={() => choose({ a: a.id })}
                  >
                    {a.label}
                    <span className="f-chip__n">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="f-status f-reveal pre">
          <p aria-live="polite" className="readout text-bone/60">
            {shown.length === PRODUCTS.length ? `${shown.length} luminaires` : `${shown.length} of ${PRODUCTS.length} luminaires`}
          </p>
          {filtered ? (
            <button type="button" className="f-clear" onClick={() => choose({ m: "all", a: "all" })}>
              Clear filters
            </button>
          ) : null}
        </div>

        <ul ref={grid} className="f-grid">
          {PRODUCTS.map((p) => {
            const on = visibleIds.has(p.id);
            return (
              <li key={p.id} className="f-card pre" data-out={on ? undefined : ""} data-flip-id={p.id}>
                <div className="f-card__stage" aria-hidden>
                  <span className="f-card__glow" />
                  <Image
                    src={productImage(p.id)}
                    width={p.img.w}
                    height={p.img.h}
                    alt=""
                    unoptimized
                    className="f-card__img"
                    style={{ maxWidth: `${(p.fit?.[0] ?? 0.62) * 100}%`, maxHeight: `${(p.fit?.[1] ?? 0.66) * 100}%` }}
                  />
                  {p.isNew ? <span className="f-new">New</span> : null}
                </div>

                <div className="f-card__body">
                  <p className="f-card__family">{p.family}</p>
                  <h3 className="f-card__name">
                    <button
                      type="button"
                      className="f-card__open"
                      aria-haspopup="dialog"
                      tabIndex={on ? 0 : -1}
                      onClick={() => setActiveId(p.id)}
                    >
                      {p.name}
                    </button>
                  </h3>
                  <ul className="f-card__keys" aria-label="Key specifications">
                    {p.keys.map((k) => (
                      <li key={k}>{k}</li>
                    ))}
                  </ul>
                </div>

                <div className="f-card__foot">
                  <a
                    className="f-card__pdf"
                    href={productDatasheet(p.id)}
                    target="_blank"
                    rel="noopener"
                    tabIndex={on ? 0 : -1}
                    aria-label={`${p.name} datasheet, PDF, ${p.datasheet.kb} KB`}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden>
                      <path d="M8 2.5v8M4.5 7.5L8 11l3.5-3.5M3 13.5h10" />
                    </svg>
                    Datasheet
                    <span className="f-card__pdf-meta">PDF · {p.datasheet.kb} KB</span>
                  </a>
                  <span className="f-card__more" aria-hidden>
                    Specs
                    <svg viewBox="0 0 16 16">
                      <path d="M3 8h10M9 4l4 4-4 4" />
                    </svg>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        {remaining > 0 ? (
          <div className="f-more">
            <button type="button" className="f-more__btn" onClick={(e) => loadMore(e.detail === 0)}>
              Load more
              <span className="f-more__n">+{Math.min(PAGE, remaining)}</span>
            </button>
            <p className="readout text-bone/45">
              Showing {visibleIds.size} of {shown.length}
            </p>
          </div>
        ) : null}
      </div>

      <SpecSheet
        product={active}
        index={activeIndex}
        total={shown.length}
        onStep={step}
        onClosed={() => setActiveId(null)}
      />
    </section>
  );
}
