"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import {
  ARRIVAL,
  LAYOUTS,
  MAX_MODULES,
  MODULES,
  MODULE_ORDER,
  driverFor,
  layoutOf,
  moduleLines,
  placeModules,
  totalWatts,
  trackLength,
  type Finish,
  type LayoutId,
  type ModuleType,
  type Mounting,
  type Placed,
} from "@/legacy/home-2026-12-21/content/track";
import { ENQUIRY_EMAIL, PRODUCTS, productDatasheet } from "@/legacy/home-2026-12-21/content/catalogue";
import { setTrack, trackRuntime } from "@/legacy/home-2026-12-21/lib/track-runtime";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { TrackView } from "@/legacy/home-2026-12-21/components/canvas/Stage";
import { LayoutIcon, ModuleIcon } from "./TrackIcons";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const DATASHEET = PRODUCTS.find((p) => p.id === "magnetic-48v-25");

let nextId = 1;
const withIds = (list: Omit<Placed, "id">[]) => list.map((m) => ({ ...m, id: nextId++ }));

/**
 * Chapter 05 — one track, endless compositions. A normal-height section: as it
 * arrives the 48 V magnetic track bends from a straight run into an ARC loop and
 * modules click on one by one. Then it's the visitor's: change the layout, add,
 * resize or remove modules, and take the bill of materials into an enquiry.
 */
export function Track() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const timers = useRef<number[]>([]);
  const webgl = useLight((s) => s.webgl);

  const [layout, setLayout] = useState<LayoutId>("straight");
  const [mounting, setMounting] = useState<Mounting>("surface");
  const [finish, setFinish] = useState<Finish>("black");
  const [modules, setModules] = useState<Placed[]>([]);
  const [selected, setSelected] = useState<number | null>(null);

  const l = layoutOf(layout);
  const placement = placeModules(l, modules);
  const watts = totalWatts(modules);
  const picked = modules.find((m) => m.id === selected) ?? null;

  // ---- hand the composition to the frame loop
  useEffect(() => {
    setTrack({ layout, mounting, finish, selected: selected ?? -1 });
    if (placement) setTrack({ modules: modules.map((m) => ({ ...m, s: placement.get(m.id) ?? 0 })) });
  }, [layout, mounting, finish, modules, selected, placement]);

  useEffect(() => {
    const rt = trackRuntime;
    rt.stage = stage.current;
    rt.label = label.current;
    return () => {
      rt.stage = null;
      rt.label = null;
      rt.pointer.inside = false;
      rt.hover = -1;
    };
  }, []);

  /** the visitor takes over: stop the arrival sequence where it is */
  const takeOver = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const arrive = () => {
    takeOver();
    const list = withIds(ARRIVAL.modules);
    if (still()) {
      setLayout(ARRIVAL.layout);
      setModules(list);
      return;
    }
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(350, () => setLayout(ARRIVAL.layout));
    list.forEach((m, i) => at(2000 + i * 190, () => setModules((cur) => [...cur, m])));
  };

  useEffect(() => () => takeOver(), []);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;

      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => useLight.getState().setViewVisible("track", self.isActive),
      });

      if (still()) {
        gsap.set(".t-intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".t-reveal", { autoAlpha: 1 });
        arrive();
        return;
      }

      ScrollTrigger.create({
        trigger: section,
        start: "top 62%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".t-intro .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" });
          gsap.fromTo(".t-reveal", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out", delay: 0.3 });
          arrive();
        },
      });
    },
    { scope: root },
  );

  // ---- composition
  const fits = (lay: LayoutId, list: Placed[]) => placeModules(layoutOf(lay), list) !== null;
  const canAdd = (type: ModuleType) =>
    modules.length < MAX_MODULES && fits(layout, [...modules, { id: -1, type, size: MODULES[type].def }]);

  const add = (type: ModuleType) => {
    takeOver();
    if (!canAdd(type)) return;
    const m = { id: nextId++, type, size: MODULES[type].def };
    setModules((cur) => [...cur, m]);
    setSelected(m.id);
  };
  const remove = (id: number) => {
    takeOver();
    setModules((cur) => cur.filter((m) => m.id !== id));
    setSelected(null);
  };
  const resize = (id: number, size: number) => {
    takeOver();
    const next = modules.map((m) => (m.id === id ? { ...m, size } : m));
    if (fits(layout, next)) setModules(next);
  };
  const chooseLayout = (id: LayoutId) => {
    takeOver();
    if (fits(id, modules)) setLayout(id);
  };
  const clear = () => {
    takeOver();
    setModules([]);
    setSelected(null);
  };

  // ---- the stage: point at a module to see it, click to pick it
  const toNdc = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = trackRuntime.pointer;
    p.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    p.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    p.inside = true;
  };
  const onStageClick = () => {
    const hit = trackRuntime.hit;
    if (hit >= 0) {
      takeOver();
      setSelected(hit === selected ? null : hit);
    } else setSelected(null);
  };

  // ---- the enquiry carries the bill of materials
  const lines = moduleLines(modules);
  const body = [
    `Layout: ${l.name} (${l.bill}), ${trackLength(l).toFixed(1)} m of 48 V magnetic track, 25 mm`,
    `Mounting: ${mounting === "surface" ? "Surface" : "Concealed"} · Finish: ${finish === "black" ? "Black" : "White"}`,
    "",
    "Modules:",
    ...(lines.length ? lines : ["(none yet)"]),
    "",
    `Total load: ${watts} W at 48 V · Supply: ${driverFor(watts)}`,
    "",
    "Project:",
    "Location:",
    "Timeline:",
  ].join("\n");
  const mailto = `mailto:${ENQUIRY_EMAIL}?subject=${encodeURIComponent(`Magnetic track layout: ${l.name}`)}&body=${encodeURIComponent(body)}`;

  return (
    <section ref={root} id="track" aria-labelledby="track-title" className="track relative">
      {/* 3D stage */}
      <div
        ref={stage}
        className="t-stage"
        onPointerMove={(e) => (e.pointerType === "mouse" ? toNdc(e) : undefined)}
        onPointerDown={(e) => (e.pointerType !== "mouse" ? toNdc(e) : undefined)}
        onPointerLeave={() => (trackRuntime.pointer.inside = false)}
        onClick={onStageClick}
      >
        {webgl ? <TrackView /> : null}
        <span ref={label} className="t-tag" aria-hidden />
      </div>

      {/* copy + composer */}
      <div className="t-copy">
        <div className="t-intro">
          <h2 id="track-title" className="display text-[clamp(2.3rem,3.8vw,3.6rem)]">
            <span className="ln"><span>One track.</span></span>
            <span className="ln"><span className="text-bone/55">Endless compositions.</span></span>
          </h2>
        </div>

        <p className="t-reveal t-sub pre mt-5 max-w-md text-[15px] font-light leading-relaxed text-bone/70">
          The 48 V magnetic track, 25 mm. Spots, lasers, linear profiles and wallwashers click on by magnet and slide
          along the run, and the ARC turns it through 90° at a 300 mm radius. Compose a layout and take its bill of
          materials into your enquiry.
        </p>

        <div className="t-reveal t-block t-setup pre">
          <div role="radiogroup" aria-label="Track layout" className="t-layouts">
            {LAYOUTS.map((x) => {
              const ok = fits(x.id, modules);
              return (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={layout === x.id}
                  aria-disabled={!ok}
                  title={ok ? x.bill : "Too many modules for this layout: remove some first"}
                  className="t-layout"
                  onClick={() => chooseLayout(x.id)}
                >
                  <LayoutIcon id={x.id} />
                  <span className="t-layout__name">{x.name}</span>
                  <span className="t-layout__detail">{x.detail}</span>
                </button>
              );
            })}
          </div>
          <div className="t-options">
            <div role="radiogroup" aria-label="Mounting" className="t-seg">
              {(["surface", "concealed"] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={mounting === v} onClick={() => setMounting(v)}>
                  {v === "surface" ? "Surface" : "Concealed"}
                </button>
              ))}
            </div>
            <div role="radiogroup" aria-label="Finish" className="t-seg">
              {(["black", "white"] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={finish === v} onClick={() => setFinish(v)}>
                  <span className="t-swatch" data-finish={v} aria-hidden />
                  {v === "black" ? "Black" : "White"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="t-reveal t-block t-add pre">
          <p className="t-head">
            <span>Add a module</span>
            <span className="readout">
              {modules.length} on the track
              {modules.length ? (
                <button type="button" className="t-clear" onClick={clear}>
                  Clear
                </button>
              ) : null}
            </span>
          </p>
          <div className="t-palette">
            {MODULE_ORDER.map((type) => {
              const spec = MODULES[type];
              const ok = canAdd(type);
              return (
                <button
                  key={type}
                  type="button"
                  className="t-mod"
                  aria-disabled={!ok}
                  title={ok ? `${spec.name}: ${spec.note}` : "No room left on this layout"}
                  onClick={() => add(type)}
                >
                  <ModuleIcon type={type} />
                  <span className="t-mod__text">
                    <span className="t-mod__name">{spec.name}</span>
                    <span className="t-mod__w">+ {spec.sizes[spec.def].w} W</span>
                  </span>
                </button>
              );
            })}
          </div>

          {modules.length ? (
            <ul className="t-chips" aria-label="Modules on the track">
              {modules.map((m, i) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className="t-chip"
                    aria-pressed={selected === m.id}
                    aria-label={`${MODULES[m.type].name} ${MODULES[m.type].sizes[m.size].w} W, module ${i + 1}`}
                    onClick={() => setSelected(selected === m.id ? null : m.id)}
                    onPointerEnter={() => (trackRuntime.hover = m.id)}
                    onPointerLeave={() => (trackRuntime.hover = -1)}
                    onFocus={() => (trackRuntime.hover = m.id)}
                    onBlur={() => (trackRuntime.hover = -1)}
                  >
                    <ModuleIcon type={m.type} />
                    {MODULES[m.type].sizes[m.size].w} W
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {picked ? (
            <div className="t-edit" aria-live="polite">
              <div className="min-w-0">
                <p className="t-edit__name">{MODULES[picked.type].name}</p>
                <p className="t-edit__note">
                  {MODULES[picked.type].note} · {MODULES[picked.type].sizes[picked.size].dims}
                </p>
              </div>
              <div role="radiogroup" aria-label="Size" className="t-seg t-seg--sm">
                {MODULES[picked.type].sizes.map((sz, i) => {
                  const ok = fits(layout, modules.map((m) => (m.id === picked.id ? { ...m, size: i } : m)));
                  return (
                    <button
                      key={sz.w}
                      type="button"
                      role="radio"
                      aria-checked={picked.size === i}
                      aria-disabled={!ok}
                      title={ok ? sz.dims : "No room for this size here"}
                      onClick={() => resize(picked.id, i)}
                    >
                      {sz.w} W
                    </button>
                  );
                })}
              </div>
              <button type="button" className="t-remove" onClick={() => remove(picked.id)}>
                Remove
              </button>
            </div>
          ) : null}
        </div>

        <div className="t-reveal t-block t-sum pre">
          <dl className="t-stats" aria-live="polite">
            <div>
              <dt>Track</dt>
              <dd>{trackLength(l).toFixed(1)} m</dd>
              <dd className="t-stats__sub">{l.bill}</dd>
            </div>
            <div>
              <dt>Load at 48 V</dt>
              <dd>{watts} W</dd>
              <dd className="t-stats__sub">{modules.length} modules</dd>
            </div>
            <div>
              <dt>Supply</dt>
              <dd>{driverFor(watts)}</dd>
              <dd className="t-stats__sub">at 80 % load</dd>
            </div>
          </dl>
          <div className="t-actions">
            <a className="btn-lamp" href={productDatasheet("magnetic-48v-25")} target="_blank" rel="noopener">
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden>
                <path d="M8 2v8m0 0L4.5 6.5M8 10l3.5-3.5M3 13h10" fill="none" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              Datasheet
              {DATASHEET ? (
                <span className="btn-lamp__meta">
                  PDF · {DATASHEET.datasheet.pages} pages · {DATASHEET.datasheet.kb} KB
                </span>
              ) : null}
            </a>
            <a className="btn-ghost" href={mailto}>
              Enquire with this layout
            </a>
          </div>
          <p className="t-note">
            Control: single colour, CCT tunable over Bluetooth, or DALI DT6 / DT8 · CRI 80+ / 90+. The layout is
            indicative; a lighting specialist confirms runs, joints and feed points.
          </p>
        </div>
      </div>
    </section>
  );
}
