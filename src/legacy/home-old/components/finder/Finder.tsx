"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, Flip, ScrollTrigger, useGSAP } from "@/legacy/home-old/lib/gsap";
import { PRODUCTS, groupOf, productImage, type Product } from "@/legacy/home-old/content/catalogue";
import { INDOOR, OUTDOOR } from "@/legacy/home-old/content/range";
import { FamilyIcon } from "./FamilyIcon";
import { SpecSheet } from "./SpecSheet";
import { openEnquiry } from "@/legacy/home-old/lib/enquire";

const CATALOGUES = [
  { id: "indoor", label: "Indoor", source: "Indoor", families: INDOOR, unit: "families" },
  { id: "outdoor", label: "Outdoor", source: "Outdoor", families: OUTDOOR, unit: "families" },
] as const;
type Cat = (typeof CATALOGUES)[number]["id"];
/** c: the catalogue tab, g: a range family (or all of the catalogue) */
type Filter = { c: Cat; g: string };

const catOf = (c: Cat) => CATALOGUES.find((x) => x.id === c)!;
const matches = (p: Product, f: Filter) =>
  p.source.catalogue === catOf(f.c).source &&
  (f.g === "all" || groupOf(p) === f.g);
const isCat = (v: string | null | undefined): v is Cat => v === "indoor" || v === "outdoor";
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** cards per page in a long list (in practice the All view); Load more adds the next page */
const PAGE = 8;

/** on phones the tab row scrolls sideways: keep the chosen tab in view */
const intoView = (el: HTMLElement) => {
  const row = el.parentElement;
  if (row && row.scrollWidth > row.clientWidth)
    row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
};

/**
 * The range (white; no pinning), kept quiet as the client asked (brief,
 * 2026-12-21): the Indoor and Outdoor catalogues are two tabs; under them
 * every family of the open catalogue is a tile with a section-view pictogram,
 * and each tile narrows the luminaires below. A card is a photo and a name,
 * and opens a spec sheet; datasheets are on request, so each card asks for an
 * enquiry instead, and a last tile asks for the full catalogue.
 *
 * Links elsewhere on the page open a tab or a family as they scroll here:
 * data-range="indoor|outdoor" and data-family="<range id>".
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
  const [filter, setFilter] = useState<Filter>({ c: "indoor", g: "all" });
  const [limit, setLimit] = useState(PAGE);
  const [activeId, setActiveId] = useState<string | null>(null);

  const cat = catOf(filter.c);
  const family = cat.families.find((x) => x.id === filter.g) ?? null;
  const shown = PRODUCTS.filter((p) => matches(p, filter));
  const visibleIds = new Set(shown.slice(0, limit).map((p) => p.id));
  const remaining = shown.length - visibleIds.size;

  const choose = (next: Partial<Filter>) => {
    let f: Filter = { ...filter, ...next };
    // a new catalogue starts from its whole range; a family the index doesn't
    // hold yet still opens (its catalogue tile says where it is)
    if (next.c && next.c !== filter.c) f = { c: next.c, g: next.g ?? "all" };
    if (f.c === filter.c && f.g === filter.g) return;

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
    // the catalogue tile isn't flown: while the cards fly absolutely it would sit
    // in the first cell, so it stays hidden until they have landed, then fades in
    const ask = list.querySelector(".f-ask");
    if (ask) gsap.set(ask, { autoAlpha: 0 });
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
        if (ask) gsap.to(ask, { autoAlpha: 1, duration: 0.45, ease: "power2.out" });
        ScrollTrigger.refresh();
      },
    });
    // the cards now fly absolutely positioned, so the grid holds its old height
    // and eases to the new one; otherwise the next section would slide over them
    gsap.set(list, { height: gridHeight.current });
    tl.to(list, { height: to, duration: 0.75, ease: "expo.out" }, 0);
    flight.current = tl;
  }, [filter]);

  // links elsewhere (header, footer, applications) open a tab or a family here
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  });
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[data-range], a[data-family]");
      if (!link) return;
      const fam = link.getAttribute("data-family");
      if (fam) {
        const c = INDOOR.some((x) => x.id === fam) ? "indoor" : OUTDOOR.some((x) => x.id === fam) ? "outdoor" : null;
        if (c) chooseRef.current({ c, g: fam });
        return;
      }
      const c = link.getAttribute("data-range");
      if (isCat(c)) chooseRef.current({ c, g: "all" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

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
    <section ref={root} id="range" aria-labelledby="range-title" className="finder surface-white">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 id="range-title" className="f-title f-intro">
          <span className="ln"><span>Explore the range.</span></span>
        </h2>

        <div className="f-reveal pre f-cats">
          <div role="tablist" aria-label="Catalogue" className="f-tabs">
            {CATALOGUES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={filter.c === c.id}
                aria-controls="range-index"
                className="f-tab"
                onClick={() => choose({ c: c.id })}
              >
                {c.label}
                <span className="f-tab__n">
                  {c.families.length}
                  <span className="f-tab__unit"> {c.unit}</span>
                </span>
              </button>
            ))}
          </div>
          <button type="button" className="link-arrow" data-enquire onClick={() => openEnquiry({ topic: "Indoor and outdoor catalogues", catalogues: ["indoor", "outdoor"] })}>
            Request the catalogues
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
        </div>

        <div
          role="radiogroup"
          aria-label={`${cat.label} ${cat.unit}`}
          className="f-reveal pre f-mounts"
          style={{ "--n": cat.families.length + 1 } as React.CSSProperties}
        >
          {[{ id: "all", short: `All ${cat.label.toLowerCase()}`, kind: "Every family" }, ...cat.families].map((m) => (
            <button
              key={`${filter.c}-${m.id}`}
              type="button"
              role="radio"
              aria-checked={filter.g === m.id}
              className="f-mount"
              title={m.kind}
              onClick={(e) => {
                intoView(e.currentTarget);
                choose({ g: m.id });
              }}
            >
              <FamilyIcon id={m.id} />
              <span className="f-mount__label">{m.short}</span>
            </button>
          ))}
        </div>

        <ul ref={grid} id="range-index" className="f-grid" aria-live="polite">
          {PRODUCTS.map((p) => {
            const on = visibleIds.has(p.id);
            return (
              <li key={p.id} className="f-card pre" data-out={on ? undefined : ""} data-flip-id={p.id}>
                <div className="f-card__stage" aria-hidden>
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
                </div>
                <div className="f-card__foot">
                  <button
                    type="button"
                    className="f-card__enq"
                    data-enquire
                    tabIndex={on ? 0 : -1}
                    aria-label={`Enquire now about the ${p.name}`}
                    onClick={() =>
                      openEnquiry({
                        topic: `${p.name}, ${p.family}`,
                        message: `We'd like to know more about the ${p.name} (${p.family}), with its datasheet, for a project.`,
                      })
                    }
                  >
                    Enquire now
                  </button>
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
          {remaining === 0 ? (
            <li key={`ask-${filter.c}-${filter.g}`} className="f-ask">
              <button type="button" className="f-ask__link" data-enquire onClick={() => openEnquiry({ topic: family ? `${family.name}, ${cat.label} catalogue` : `${cat.label} catalogue`, catalogues: [filter.c] })}>
                <span className="f-ask__title">
                  {family
                    ? shown.length
                      ? `${family.name}: the rest are in the catalogue`
                      : `${family.name}: see the ${cat.label} catalogue`
                    : `The full ${cat.label.toLowerCase()} catalogue`}
                </span>
                <span className="f-ask__body">
                  {family
                    ? `${family.line} Every size, wattage and beam is on pp. ${family.pages}.`
                    : "Every luminaire with its dimensions, wattages and beam angles."}
                </span>
                <span className="f-ask__cta">
                  Request it
                  <svg viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </span>
              </button>
            </li>
          ) : null}
        </ul>

        {remaining > 0 ? (
          <div className="f-more">
            <p className="readout text-fg/70">
              Showing {visibleIds.size} of {shown.length}
            </p>
            <button type="button" className="f-more__btn" onClick={(e) => loadMore(e.detail === 0)}>
              Load more
              <span className="f-more__n">+{Math.min(PAGE, remaining)}</span>
            </button>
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
