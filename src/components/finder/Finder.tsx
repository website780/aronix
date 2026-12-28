"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap, Flip, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { PRODUCTS, groupOf, productImage, type Product } from "@/content/catalogue";
import { INDOOR, OUTDOOR, rangeAnchor, rangeImage } from "@/content/range";
import { SpecSheet } from "./SpecSheet";
import { openEnquiry } from "@/lib/enquire";

const CATALOGUES = {
  outdoor: { id: "outdoor", page: "landscape", label: "Landscape", source: "Outdoor", families: OUTDOOR },
  indoor: { id: "indoor", page: "architecture", label: "Architecture", source: "Indoor", families: INDOOR },
} as const;
type Cat = keyof typeof CATALOGUES;
const matches = (p: Product, family: string) => groupOf(p) === family;
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** All opens on one row (the client, 2026-12-28); Show all brings in the rest at once */
const FIRST = 4;

/** on phones the row of families scrolls sideways: keep the chosen one in view */
const intoView = (el: HTMLElement) => {
  const row = el.parentElement;
  if (row && row.scrollWidth > row.clientWidth)
    row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
};

/**
 * The range of one catalogue (white; no pinning), on its own page: Landscape
 * (the Outdoor catalogue) or Architecture (Indoor). Kept quiet as the client
 * asked (review, 2026-12-22): every family is a word that narrows the products
 * below. A card is a photo and a name, and opens the product's details, where
 * the one "Enquire now" is. Under All is Show all; under a family, the
 * catalogue request.
 *
 * A link opens one family as it scrolls here: data-family="<range id>" from
 * the same page, ?light=<slug> in the address from another one.
 */
export function Finder({ of, title }: { of: Cat; title: string }) {
  const cat = CATALOGUES[of];
  const products = useMemo(() => PRODUCTS.filter((p) => p.source.catalogue === cat.source), [cat]);
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const flight = useRef<gsap.core.Timeline | null>(null);
  const gridHeight = useRef(0);
  const reveal = useRef<{ from: number; focus: boolean } | null>(null);
  /** cards still rising in (scroll-in and Show all); a flight finishes them first */
  const rising = useRef<gsap.core.Tween[]>([]);
  const [filter, setFilter] = useState("all");
  const [every, setEvery] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const family = cat.families.find((x) => x.id === filter) ?? null;
  const shown = family ? products.filter((p) => matches(p, filter)) : products;
  const visible = family || every ? shown : shown.slice(0, FIRST);
  const visibleIds = new Set(visible.map((p) => p.id));

  /** a family with no product on the page yet still opens: its tile says where it is */
  const choose = (next: string) => {
    if (next === filter) return;

    const cards = grid.current?.querySelectorAll<HTMLElement>(".f-card");
    if (cards?.length && !still()) {
      // land a flight still in the air before measuring the next one
      flight.current?.progress(1);
      // every card is set at rest first: cards still rising in (scroll reveal or
      // Show all) so no other tween fights the flight, and hidden cards too,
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
    setFilter(next);
    setEvery(false);
  };

  /** the rest is appended after the last card, so nothing has to move */
  const showAll = (byKeyboard: boolean) => {
    flight.current?.progress(1);
    reveal.current = { from: visible.length, focus: byKeyboard };
    setEvery(true);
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

  // links elsewhere (the kinds above, the footer, the homepage) open a family here
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  });
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const fam = (e.target as Element | null)?.closest?.("a[data-family]")?.getAttribute("data-family");
      if (cat.families.some((x) => x.id === fam)) chooseRef.current(fam!);
    };
    document.addEventListener("click", onClick);
    // arrived from another page: at the family in the address, or at the whole
    // range (Next.js kept this page as it was left; Back to a place in it keeps that)
    const light = new URLSearchParams(window.location.search).get("light");
    const asked = cat.families.find((x) => x.slug === light)?.id ?? (window.location.hash ? null : "all");
    const wait = asked ? requestAnimationFrame(() => chooseRef.current(asked)) : 0;
    return () => {
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(wait);
    };
  }, [cat]);

  // Show all: the rest rises in below the cards already on screen
  useLayoutEffect(() => {
    const r = reveal.current;
    const list = grid.current;
    if (!r || !list) return;
    reveal.current = null;
    const fresh = shown
      .slice(r.from)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs only when the rest is asked for
  }, [every]);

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
          // cards beyond the first row wait for Show all or their family, which brings them in
          const fresh = (batch as HTMLElement[]).filter((c) => !c.dataset.shown && !("out" in c.dataset));
          if (!fresh.length) return;
          fresh.forEach((c) => (c.dataset.shown = "1"));
          rising.current.push(
            gsap.fromTo(fresh, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.07, ease: "expo.out" }),
          );
        },
      });
      // Next.js keeps this page, hidden, after a navigation, and GSAP puts the
      // cards back to unseen: coming back, they rise in again
      return () => cards.forEach((c) => delete c.dataset.shown);
    },
    { scope: root },
  );

  const activeIndex = shown.findIndex((p) => p.id === activeId);
  const active = activeIndex >= 0 ? shown[activeIndex] : null;
  const step = (dir: -1 | 1) => {
    if (activeIndex < 0) return;
    setActiveId(shown[(activeIndex + dir + shown.length) % shown.length].id);
  };

  const request = (
    <button
      type="button"
      className="btn-lamp"
      data-enquire
      onClick={() => openEnquiry({ topic: family ? `${family.name}, ${cat.label} catalogue` : `${cat.label} catalogue`, catalogues: [cat.id] })}
    >
      Request the catalogue
    </button>
  );

  return (
    <section ref={root} id={rangeAnchor(cat.page)} aria-labelledby={`${cat.page}-range-title`} className="finder surface-white">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 id={`${cat.page}-range-title`} className="f-title f-intro">
          <span className="ln"><span>{title}</span></span>
        </h2>

        <div role="radiogroup" aria-label={`${cat.label} families`} className="f-reveal pre f-fams">
          {[{ id: "all", short: "All" }, ...cat.families].map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={filter === m.id}
              className="f-fam"
              onClick={(e) => {
                intoView(e.currentTarget);
                choose(m.id);
              }}
            >
              {m.short}
            </button>
          ))}
        </div>

        <ul ref={grid} className="f-grid" aria-live="polite">
          {products.map((p) => {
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
                </div>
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
              </li>
            );
          })}
        </ul>

        {visible.length < shown.length ? (
          <div className="f-more">
            <p>
              Showing {visible.length} of {shown.length}
            </p>
            <button type="button" className="link-arrow" onClick={(e) => showAll(e.detail === 0)}>
              Show all
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M8 3v10M4 9l4 4 4-4" />
              </svg>
            </button>
          </div>
        ) : null}

        {/* nothing more to show here: the way on is the catalogue */}
        {shown.length > 0 && visible.length === shown.length ? (
          <div className="f-rest">
            <p className="f-rest__text">
              The full {family ? "family" : "range"} is in the {cat.label} catalogue.
            </p>
            {request}
          </div>
        ) : null}
        {family && shown.length === 0 ? (
          <div className="f-rest f-rest--family">
            <div className="f-card__stage">
              <Image
                src={rangeImage(family.id)}
                width={family.img.w}
                height={family.img.h}
                alt={family.name}
                unoptimized
                className="f-card__img"
                style={{ maxWidth: "62%", maxHeight: "66%" }}
              />
            </div>
            <div className="f-rest__body">
              <h3 className="f-rest__name">{family.name}</h3>
              <p className="f-rest__text">
                {family.line} The full family is in the {cat.label} catalogue.
              </p>
              {request}
            </div>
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
