"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, Flip, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import {
  APPLICATIONS,
  PRODUCTS,
  groupOf,
  productDatasheet,
  productImage,
  type Application,
  type Product,
} from "@/legacy/home-2026-12-21/content/catalogue";
import { INDOOR, OUTDOOR } from "@/legacy/home-2026-12-21/content/range";
import { FamilyIcon } from "./FamilyIcon";
import { SpecSheet } from "./SpecSheet";
import { openEnquiry } from "@/legacy/home-2026-12-21/lib/enquire";

const CATALOGUES = [
  { id: "indoor", label: "Indoor", source: "Indoor", families: INDOOR, unit: "families" },
  { id: "outdoor", label: "Outdoor", source: "Outdoor", families: OUTDOOR, unit: "series" },
] as const;
type Cat = (typeof CATALOGUES)[number]["id"];
/** c: the catalogue tab, g: a range family (or all of the catalogue), a: the kind of space */
type Filter = { c: Cat; g: string; a: Application | "all" };
type View = "grid" | "list";

const catOf = (c: Cat) => CATALOGUES.find((x) => x.id === c)!;
const matches = (p: Product, f: Filter) =>
  p.source.catalogue === catOf(f.c).source &&
  (f.g === "all" || groupOf(p) === f.g) &&
  (f.a === "all" || p.applications.includes(f.a));
const count = (f: Filter) => PRODUCTS.filter((p) => matches(p, f)).length;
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
 * The range and the finder in one section (white; no pinning). The Indoor and
 * Outdoor catalogues are two tabs; under them every family of the open
 * catalogue is a tile with a section-view pictogram, so the whole range reads
 * at a glance and each tile narrows the index below. Then the kinds of space,
 * a grid/list switch, and the luminaires as grey catalogue tiles or rows to
 * compare. Every luminaire opens a spec sheet and links its PDF datasheet; a
 * last tile asks for the catalogue, which holds the rest of each family.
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
  const [filter, setFilter] = useState<Filter>({ c: "indoor", g: "all", a: "all" });
  const [limit, setLimit] = useState(PAGE);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [view, setView] = useState<View>("grid");
  const firstView = useRef(true);

  const cat = catOf(filter.c);
  const family = cat.families.find((x) => x.id === filter.g) ?? null;
  const inCat = PRODUCTS.filter((p) => matches(p, { c: filter.c, g: "all", a: "all" })).length;
  const shown = PRODUCTS.filter((p) => matches(p, filter));
  const visibleIds = new Set(shown.slice(0, limit).map((p) => p.id));
  const remaining = shown.length - visibleIds.size;
  const filtered = filter.g !== "all" || filter.a !== "all";

  const choose = (next: Partial<Filter>) => {
    let f: Filter = { ...filter, ...next };
    // a new catalogue starts from its whole range
    if (next.c && next.c !== filter.c) f = { c: next.c, g: next.g ?? "all", a: "all" };
    // a family the index doesn't hold yet still opens (its catalogue tile says
    // where it is); otherwise never leave the pair empty: drop the other filter
    if (count(f) === 0) f = "a" in next ? { ...f, g: "all" } : { ...f, a: "all" };
    if (f.c === filter.c && f.g === filter.g && f.a === filter.a) return;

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

  /** grid or list: the index fades out, changes layout and fades back in */
  const switchView = (v: View) => {
    if (v === view) return;
    const list = grid.current;
    flight.current?.progress(1);
    if (!list || still()) {
      setView(v);
      return;
    }
    gsap.to(list, { autoAlpha: 0, y: 6, duration: 0.18, ease: "power1.in", onComplete: () => setView(v) });
  };

  useLayoutEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    const list = grid.current;
    if (!list) return;
    if (still()) gsap.set(list, { autoAlpha: 1, y: 0 });
    else gsap.fromTo(list, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "expo.out" });
    ScrollTrigger.refresh();
  }, [view]);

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
        if (c) chooseRef.current({ c, g: fam, a: "all" });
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
        <div className="f-head">
          <h2 id="range-title" className="f-title f-intro">
            <span className="ln"><span>One maker,</span></span>
            <span className="ln"><span>indoors and out.</span></span>
          </h2>
          <p className="f-reveal f-lede pre">
            {INDOOR.length === 8 ? "Eight" : INDOOR.length} indoor families and {OUTDOOR.length === 7 ? "seven" : OUTDOOR.length} outdoor
            series from the 2026 catalogues. Pick a family or a kind of space, open any luminaire for its specifications,
            or switch to the list to compare them line by line.
          </p>
        </div>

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
          {[{ id: "all", short: `All ${cat.label.toLowerCase()}`, kind: `Every ${cat.unit === "series" ? "series" : "family"}` }, ...cat.families].map((m) => {
            const n = count({ c: filter.c, g: m.id, a: filter.a });
            // a series with nothing in the index yet is still a real series: it opens
            // its catalogue tile, so it is only dimmed when a space filter empties it
            const indexed = count({ c: filter.c, g: m.id, a: "all" }) > 0;
            return (
              <button
                key={`${filter.c}-${m.id}`}
                type="button"
                role="radio"
                aria-checked={filter.g === m.id}
                aria-label={indexed ? `${m.short}, ${n} luminaires` : `${m.short}, in the catalogue`}
                className="f-mount"
                data-empty={n === 0 && indexed ? "" : undefined}
                title={m.kind}
                onClick={(e) => {
                  intoView(e.currentTarget);
                  choose({ g: m.id });
                }}
              >
                <FamilyIcon id={m.id} />
                <span className="f-mount__label">{m.short}</span>
                {indexed ? <span className="f-mount__n">{n}</span> : null}
              </button>
            );
          })}
        </div>

        <p className="f-reveal pre f-fam" aria-live="polite">
          {family ? (
            <>
              <span className="f-fam__name">{family.name}</span>
              <span className="f-fam__line">{family.line}</span>
              <span className="f-fam__pages">
                {cat.label} catalogue, pp. {family.pages}
              </span>
            </>
          ) : (
            <>
              <span className="f-fam__name">The {cat.label.toLowerCase()} range</span>
              <span className="f-fam__line">
                {inCat} luminaires to browse here; every {cat.unit === "series" ? "series" : "family"} in full is in the{" "}
                {cat.label} catalogue.
              </span>
            </>
          )}
        </p>

        <div className="f-reveal pre f-sub">
          <div className="f-spaces">
            <span className="f-sub__label">Space</span>
            <div role="radiogroup" aria-label="Kind of space" className="f-spaces__row">
              {[{ id: "all" as const, label: "Any" }, ...APPLICATIONS].map((a) => {
                const n = count({ c: filter.c, g: filter.g, a: a.id });
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={filter.a === a.id}
                    className="f-space"
                    data-empty={n === 0 ? "" : undefined}
                    onClick={(e) => {
                      intoView(e.currentTarget);
                      choose({ a: a.id });
                    }}
                  >
                    {a.label}
                    <span className="f-space__n">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="f-status">
            <p aria-live="polite" className="readout text-fg/75">
              {shown.length === inCat ? `${shown.length} luminaires` : `${shown.length} of ${inCat} luminaires`}
            </p>
            {filtered ? (
              <button type="button" className="f-clear" onClick={() => choose({ g: "all", a: "all" })}>
                Clear
              </button>
            ) : null}
            <div role="group" aria-label="View" className="f-views">
              <button
                type="button"
                className="f-view"
                aria-pressed={view === "grid"}
                aria-label="Show as a grid"
                onClick={() => switchView("grid")}
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M2.5 2.5h4v4h-4zM9.5 2.5h4v4h-4zM2.5 9.5h4v4h-4zM9.5 9.5h4v4h-4z" />
                </svg>
              </button>
              <button
                type="button"
                className="f-view"
                aria-pressed={view === "list"}
                aria-label="Show as a list"
                onClick={() => switchView("list")}
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M2 3.5h12M2 8h12M2 12.5h12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <ul ref={grid} id="range-index" className="f-grid" data-view={view}>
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
                <ul className="f-card__keys" aria-label="Key specifications">
                  {p.keys.map((k) => (
                    <li key={k}>{k}</li>
                  ))}
                </ul>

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
          {remaining === 0 ? (
            <li key={`ask-${filter.c}-${filter.g}`} className="f-ask">
              <button type="button" className="f-ask__link" data-enquire onClick={() => openEnquiry({ topic: family ? `${family.name}, ${cat.label} catalogue` : `${cat.label} catalogue`, catalogues: [filter.c] })}>
                <span className="f-ask__title">
                  {family
                    ? shown.length
                      ? `${family.name}: the rest are in the catalogue`
                      : `${family.name} is in the ${cat.label} catalogue`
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
