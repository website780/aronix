"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { EVENING, FIXTURES, PHASES, clock, phaseAt, schemeLines } from "@/legacy/home-2026-12-21/content/villa";
import { productDatasheet } from "@/legacy/home-2026-12-21/content/catalogue";
import { setVilla, setVillaMarker, villaRuntime } from "@/legacy/home-2026-12-21/lib/villa-runtime";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { useSettle } from "@/legacy/home-2026-12-21/lib/useSettle";
import { VillaView } from "@/legacy/home-2026-12-21/components/canvas/Stage";
import { openEnquiry } from "@/legacy/home-2026-12-21/lib/enquire";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SPAN = EVENING.end - EVENING.start;
const pct = (t: number) => `${((t - EVENING.start) / SPAN) * 100}%`;
/** the card opens on the side away from the light it describes */
const CARD_SIDE = ["left", "left", "left", "left", "right", "right", "left"] as const;
const litBy = (t: number) => FIXTURES.filter((f) => t >= f.on).length;

/**
 * After sunset (dark, 3D, not pinned). A normal-height section: as it arrives the evening
 * plays once, from golden hour to night, and the seven outdoor series switch on
 * in turn. Then the visitor drags the evening, and picks a series to see only
 * its light, with its specs and datasheet.
 */
export function Villa() {
  const root = useRef<HTMLElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const clockEl = useRef<HTMLSpanElement>(null);
  const phaseEl = useRef<HTMLSpanElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const webgl = useLight((s) => s.webgl);

  // one screen: it settles to fill the viewport when scrolled towards (desktop layout)
  useSettle(root, "(min-width: 1024px)");

  const [lit, setLit] = useState(() => litBy(EVENING.play[0]));
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);

  /** move the evening: the frame loop reads the runtime; the readouts are set directly */
  const setTime = useCallback((t: number) => {
    setVilla({ time: t });
    if (range.current) {
      range.current.value = String(Math.round(t));
      range.current.style.setProperty("--p", pct(t));
      range.current.setAttribute("aria-valuetext", `${clock(t)}, ${phaseAt(t)}`);
    }
    if (clockEl.current) clockEl.current.textContent = clock(t);
    if (phaseEl.current) phaseEl.current.textContent = phaseAt(t);
    setLit(litBy(t));
  }, []);

  const stop = () => {
    tween.current?.kill();
    tween.current = null;
    setPlaying(false);
  };

  const play = (from?: number) => {
    stop();
    const start = from ?? (villaRuntime.time >= EVENING.play[1] - 1 ? EVENING.play[0] : villaRuntime.time);
    const end = EVENING.play[1];
    const proxy = { t: start };
    setTime(start);
    setPlaying(true);
    tween.current = gsap.to(proxy, {
      t: end,
      // 12.5 evening minutes a second: the whole stretch in about 7 s
      duration: (end - start) / 12.5,
      ease: from !== undefined ? "sine.inOut" : "none",
      onUpdate: () => setTime(proxy.t),
      onComplete: () => {
        tween.current = null;
        setPlaying(false);
      },
    });
  };

  useEffect(() => {
    setVilla({ time: EVENING.play[0] });
    return () => {
      tween.current?.kill();
      setVilla({ solo: -1, focus: -1 });
    };
  }, [setTime]);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => useLight.getState().setViewVisible("villa", self.isActive),
      });
      if (still()) {
        gsap.set(".v-intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".v-reveal", { autoAlpha: 1 });
        setTime(EVENING.still);
        return;
      }
      ScrollTrigger.create({
        trigger: section,
        start: "top 55%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".v-intro .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" });
          gsap.fromTo(".v-reveal", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out", delay: 0.3 });
          play(EVENING.play[0]);
        },
      });
    },
    { scope: root },
  );

  // ---- one series at a time: hover previews it, a click keeps it
  const preview = (i: number | null) => setVilla({ solo: i ?? picked ?? -1 });
  const pick = (i: number) => {
    const next = picked === i ? null : i;
    setPicked(next);
    setVilla({ solo: next ?? -1, focus: next ?? -1 });
  };

  const f = picked !== null ? FIXTURES[picked] : null;
  const body = [
    "Landscape and façade scheme, after the villa evening on aronix.in:",
    "",
    ...schemeLines(),
    "",
    "All at 3000 K. Project:",
    "Location:",
    "Timeline:",
  ].join("\n");

  return (
    <section ref={root} id="villa" aria-labelledby="villa-title" className="villa relative">
      <div className="v-stage">
        {webgl ? <VillaView /> : null}
        {FIXTURES.map((x, i) => (
          <button
            key={x.id}
            type="button"
            ref={(el) => setVillaMarker(i, el)}
            className="v-pin"
            data-state="out"
            aria-pressed={picked === i}
            aria-label={`${x.series}: ${x.product}, ${x.where.toLowerCase()}`}
            onPointerEnter={() => preview(i)}
            onPointerLeave={() => preview(null)}
            onFocus={() => preview(i)}
            onBlur={() => preview(null)}
            onClick={() => pick(i)}
          >
            <span className="v-pin__dot" aria-hidden />
            <span className="v-pin__tag" aria-hidden>
              {x.series} · {x.product}
            </span>
          </button>
        ))}
      </div>

      <div className="v-intro">
        <h2 id="villa-title" className="v-title">
          <span className="ln"><span>After sunset.</span></span>
          <span className="ln"><span>Seven series, in turn.</span></span>
        </h2>
        <div className="v-intro__more">
          <p className="v-reveal v-lede pre">
            One villa from golden hour to night. SERA and VARCO on the walls, ORTO along the path, ACUTA on the stone,
            PASSO under the tree, ACQUA in the pool and URBE at the drive, all at 3000 K. Drag the evening, or pick a
            series to see only its light.
          </p>
          <button type="button" className="v-reveal v-enquire pre link-arrow" data-enquire onClick={() => openEnquiry({ topic: "Outdoor scheme: the villa", type: "Façade and landscape", message: body })}>
            Enquire about this scheme
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
        </div>
      </div>

      <div className="v-bar">
        <div className="v-reveal v-time pre">
          <button
            type="button"
            className="v-play"
            aria-label={playing ? "Pause the evening" : "Play the evening"}
            onClick={() => (playing ? stop() : play())}
          >
            {playing ? (
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                <path d="M5 3v10M11 3v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                <path d="M5 3l8 5-8 5z" fill="currentColor" />
              </svg>
            )}
          </button>
          <p className="v-clock" aria-hidden>
            <span ref={clockEl} className="v-clock__t">{clock(EVENING.play[0])}</span>
            <span ref={phaseEl} className="v-clock__p">{phaseAt(EVENING.play[0])}</span>
          </p>
          <div className="v-track">
            <input
              ref={range}
              type="range"
              min={EVENING.start}
              max={EVENING.end}
              step={1}
              defaultValue={EVENING.play[0]}
              style={{ "--p": pct(EVENING.play[0]) } as CSSProperties}
              aria-label="Time of evening"
              className="v-range"
              onPointerDown={stop}
              onKeyDown={stop}
              onInput={(e) => setTime(Number(e.currentTarget.value))}
            />
            <div className="v-ticks" aria-hidden>
              {FIXTURES.map((x, i) => (
                <span key={x.id} className="v-tick" style={{ left: pct(x.on) }} data-lit={i < lit} />
              ))}
              {PHASES.map((p) => (
                <span key={p.label} className="v-phase" data-first={p.at === EVENING.start} style={{ left: pct(p.at) }}>
                  {p.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <ul className="v-reveal v-series pre" aria-label="The seven series">
          {FIXTURES.map((x, i) => (
            <li key={x.id}>
              <button
                type="button"
                className="v-chip"
                aria-pressed={picked === i}
                data-lit={i < lit}
                onPointerEnter={() => preview(i)}
                onPointerLeave={() => preview(null)}
                onFocus={() => preview(i)}
                onBlur={() => preview(null)}
                onClick={() => pick(i)}
              >
                <span className="v-chip__series">
                  <span className="v-chip__led" aria-hidden />
                  {x.series}
                  <span className="v-chip__at">{clock(x.on)}</span>
                </span>
                <span className="v-chip__product">{x.product}</span>
                <span className="v-chip__on">{x.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {f ? (
        <aside className="v-card" data-side={CARD_SIDE[picked!]} aria-live="polite" aria-label={`${f.series} ${f.product}`}>
          <div className="v-card__head">
            <div>
              <p className="v-card__series">
                {f.series} · {f.kind}
              </p>
              <p className="v-card__name">{f.product}</p>
              <p className="v-card__where">
                Shown: {f.qty} × {f.shown}, {f.where.toLowerCase()}
              </p>
            </div>
            <button type="button" className="v-card__close" aria-label="Show all seven series" onClick={() => pick(picked!)}>
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden>
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>
          <dl className="v-card__specs">
            {f.specs.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="v-card__actions">
            <a className="btn-lamp" href={productDatasheet(f.datasheet.file)} target="_blank" rel="noopener">
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden>
                <path d="M8 2v8m0 0L4.5 6.5M8 10l3.5-3.5M3 13h10" />
              </svg>
              Datasheet
              <span className="btn-lamp__meta">
                PDF · {f.datasheet.pages} {f.datasheet.pages > 1 ? "pages" : "page"} · {f.datasheet.kb} KB
              </span>
            </a>
          </div>
          <p className="v-card__src">Catalogue: {f.source}</p>
        </aside>
      ) : null}
    </section>
  );
}
