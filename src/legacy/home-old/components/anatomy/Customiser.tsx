"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-old/lib/gsap";
import { useSettle } from "@/legacy/home-old/lib/useSettle";
import {
  BEAMS,
  BODY_FINISHES,
  CCTS,
  CRIS,
  CUSTOMISER,
  DEFAULT_CONFIG,
  DRIVERS,
  GROUPS,
  LENSES,
  MOUNTINGS,
  REFLECTOR_FINISHES,
  WATTS,
  describe,
  type Config,
  type GroupId,
} from "@/legacy/home-old/content/anatomy";
import { anatomyRuntime } from "@/legacy/home-old/lib/anatomy-runtime";
import { useLight } from "@/legacy/home-old/lib/light-store";
import { kelvinCss } from "@/legacy/home-old/lib/kelvin";
import { AnatomyView } from "@/legacy/home-old/components/canvas/Stage";
import { openEnquiry } from "@/legacy/home-old/lib/enquire";

type Mode = "exploded" | "installed";

/**
 * The view that shows each option's change: the light (wattage, beam, Kelvin,
 * colour rendering) and the ceiling cut-out (mounting) installed and lit; the
 * finishes, lens and driver taken apart.
 */
const VIEW_FOR: Record<keyof Config, Mode> = {
  watt: "installed",
  beam: "installed",
  cct: "installed",
  cri: "installed",
  mounting: "installed",
  body: "exploded",
  reflector: "exploded",
  lens: "exploded",
  driver: "exploded",
};
/** the view each group of options opens on */
const VIEW_FOR_GROUP: Record<GroupId, Mode> = { light: "installed", design: "exploded", tech: "exploded" };

/** keep in step with the stacked layout in globals.css */
const STACKED = "(max-width: 767px), (max-width: 1023px) and (orientation: portrait)";
const COB = 3; // the COB's index in the rig's parts

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** a row of choices, one of them on */
function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
  format = (v) => String(v),
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  format?: (v: T) => string;
}) {
  return (
    <div className="cz-field">
      <p className="cz-field__label">{label}</p>
      <div role="radiogroup" aria-label={label} className="cz-opts">
        {options.map((o) => (
          <button key={String(o)} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}>
            {format(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** a slider over a few fixed steps, with its value and both ends */
function Steps({
  label,
  steps,
  value,
  unit,
  onChange,
}: {
  label: string;
  steps: number[];
  value: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const i = Math.max(0, steps.indexOf(value));
  const pct = (i / (steps.length - 1)) * 100;
  return (
    <div className="cz-field">
      <div className="cz-field__head">
        <label htmlFor={id} className="cz-field__label">
          {label}
        </label>
        <span className="cz-field__value">
          {value}
          {unit}
        </span>
      </div>
      <div className="cz-slider">
        <span>
          {steps[0]}
          {unit}
        </span>
        <input
          id={id}
          type="range"
          min={0}
          max={steps.length - 1}
          step={1}
          value={i}
          aria-valuetext={`${value}${unit}`}
          onChange={(e) => onChange(steps[Number(e.target.value)])}
          className="range cz-range"
          style={{ ["--val" as string]: `${pct}%` }}
        />
        <span>
          {steps[steps.length - 1]}
          {unit}
        </span>
      </div>
    </div>
  );
}

/**
 * Product customisation. The COB downlight comes apart as the section
 * arrives; the visitor configures it in three groups (light performance,
 * design and optics, technology). Each choice turns the model to the view that
 * shows it: installed in a ceiling and lit at the chosen wattage, Kelvin and
 * beam, or taken apart for the finishes, lens and driver. The visitor can also
 * switch views by hand, and sends the configuration as an enquiry.
 */
export function Customiser() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const chipLabel = useRef<HTMLDivElement>(null);
  const mirror = useRef<HTMLCanvasElement>(null);
  const modeTl = useRef<gsap.core.Timeline | null>(null);
  const drag = useRef<{ x: number; t: number; id: number } | null>(null);

  const webgl = useLight((s) => s.webgl);
  const [mode, setMode] = useState<Mode>("exploded");
  const [group, setGroup] = useState<GroupId>("light");
  const [cfg, setCfg] = useState<Config>(DEFAULT_CONFIG);
  const tabsId = useId();

  // the rig positions the COB's label; nothing else on the model is picked or labelled
  useEffect(() => {
    const rt = anatomyRuntime;
    rt.centred = true;
    rt.frameFit = 1;
    rt.markerEls = Array.from({ length: 6 }, (_, i) => (i === COB ? chipLabel.current : null));
    rt.cardEl = null;
    rt.mirrorEl = mirror.current;
    rt.leadEl = null;
    rt.onActive = null;
    const mq = window.matchMedia(STACKED);
    const measure = () => (rt.stacked = mq.matches);
    measure();
    mq.addEventListener("change", measure);
    return () => {
      mq.removeEventListener("change", measure);
      rt.centred = false;
      rt.markerEls = [];
      rt.mirrorEl = null;
    };
  }, [webgl]);

  useEffect(() => {
    Object.assign(anatomyRuntime, {
      body: cfg.body,
      reflector: cfg.reflector,
      watt: cfg.watt,
      cct: cfg.cct,
      beam: cfg.beam,
      trimless: cfg.mounting === "Trimless",
    });
  }, [cfg]);

  // one screen: it settles to fill the viewport when scrolled towards (desktop)
  useSettle(root, "(min-width: 1024px) and (min-height: 760px)");

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const rt = anatomyRuntime;

      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => useLight.getState().setViewVisible("anatomy", self.isActive),
      });

      if (reducedMotion()) {
        Object.assign(rt, { explode: 1, markers: 1 });
        gsap.set(".cz-title .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".cz-reveal", { autoAlpha: 1 });
        return;
      }

      // plays once, on its own clock — scrolling is never held
      ScrollTrigger.create({
        trigger: section,
        start: "top 62%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".cz-title .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" });
          gsap.fromTo(".cz-reveal", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.06, ease: "expo.out", delay: 0.3 });
          gsap.to(rt, { explode: 1, duration: 1.9, ease: "power3.inOut", delay: 0.25, overwrite: "auto" });
          gsap.to(rt, { markers: 1, duration: 0.6, delay: 1.8, overwrite: "auto" });
        },
      });

      return () => Object.assign(rt, { explode: 0, install: 0, ceiling: 0, ignite: 0, markers: 0, pinned: -1 });
    },
    { scope: root },
  );

  const show = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    const rt = anatomyRuntime;
    modeTl.current?.kill();
    const tl = gsap.timeline({ defaults: { ease: "power2.inOut", overwrite: "auto" } });
    if (next === "installed") {
      tl.to(rt, { markers: 0, duration: 0.3 }, 0)
        .to(rt, { explode: 0, duration: 1.1 }, 0)
        .to(rt, { install: 1, duration: 1.3 }, 0.25)
        .to(rt, { ceiling: 1, duration: 0.9, ease: "power2.in" }, 0.85)
        .to(rt, { ignite: 1, duration: 0.9, ease: "power2.out" }, 1.45);
    } else {
      tl.to(rt, { ignite: 0, duration: 0.35 }, 0)
        .to(rt, { ceiling: 0, duration: 0.6 }, 0.1)
        .to(rt, { install: 0, duration: 1.1 }, 0.4)
        .to(rt, { explode: 1, duration: 1.2 }, 0.75)
        .to(rt, { markers: 1, duration: 0.5 }, 1.7);
    }
    if (reducedMotion()) tl.progress(1);
    modeTl.current = tl;
  };

  // choosing an option shows it on the model, in the view where it can be seen
  const set = <K extends keyof Config>(k: K, v: Config[K]) => {
    setCfg((c) => ({ ...c, [k]: v }));
    show(VIEW_FOR[k]);
  };
  const pickGroup = (g: GroupId) => {
    setGroup(g);
    show(VIEW_FOR_GROUP[g]);
  };

  // drag to turn the model
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = { x: e.clientX, t: performance.now(), id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(8, now - d.t) / 1000;
    anatomyRuntime.dragVelocity = Math.max(-14, Math.min(14, ((e.clientX - d.x) * 0.012) / dt));
    d.x = e.clientX;
    d.t = now;
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const beamMax = Math.tan((BEAMS[BEAMS.length - 1] / 2) * (Math.PI / 180));

  return (
    <section ref={root} id="customise" aria-labelledby="cz-title" className="cz surface-white">
      <div className="cz__panel">
        <h2 id="cz-title" className="display cz-title">
          {CUSTOMISER.title.map((l) => (
            <span key={l} className="ln">
              <span>{l}</span>
            </span>
          ))}
        </h2>
        <p className="cz-reveal pre cz__lede">{CUSTOMISER.lede}</p>

        <div role="tablist" aria-label="Options" className="cz-reveal pre cz-tabs">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              id={`${tabsId}-${g.id}`}
              aria-selected={group === g.id}
              aria-controls={`${tabsId}-${g.id}-panel`}
              onClick={() => pickGroup(g.id)}
              className="cz-tab"
            >
              <span className="cz-tab__n">{g.n}</span>
              {g.name}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`${tabsId}-${group}-panel`}
          aria-labelledby={`${tabsId}-${group}`}
          className="cz-reveal pre cz__group"
        >
          {group === "light" ? (
            <>
              <Steps label="Wattage" steps={WATTS} value={cfg.watt} unit=" W" onChange={(v) => set("watt", v)} />
              <div className="cz-beam">
                <Steps label="Beam angle" steps={BEAMS} value={cfg.beam} unit="°" onChange={(v) => set("beam", v)} />
                <div role="radiogroup" aria-label="Beam angle preview" className="cz-beams">
                  {BEAMS.map((b) => {
                    const r = Math.tan((b / 2) * (Math.PI / 180)) / beamMax;
                    return (
                      <button
                        key={b}
                        type="button"
                        role="radio"
                        aria-checked={cfg.beam === b}
                        aria-label={`${b}° beam`}
                        onClick={() => set("beam", b)}
                        style={{ ["--d" as string]: `${Math.round(8 + 30 * r)}px`, ["--glow" as string]: kelvinCss(cfg.cct) } as CSSProperties}
                      >
                        <span />
                      </button>
                    );
                  })}
                </div>
              </div>
              <Choice label="Colour temperature" options={CCTS} value={cfg.cct} onChange={(v) => set("cct", v)} format={(v) => `${v}K`} />
              <Choice label="True colour (CRI)" options={CRIS} value={cfg.cri} onChange={(v) => set("cri", v)} />
            </>
          ) : null}

          {group === "design" ? (
            <>
              <div className="cz-field">
                <p className="cz-field__label">Body</p>
                <div role="radiogroup" aria-label="Body" className="cz-swatches">
                  {BODY_FINISHES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={cfg.body === f.id}
                      onClick={() => set("body", f.id)}
                      style={{ "--chip": f.swatch } as CSSProperties}
                    >
                      <span className="cz-swatch" />
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="cz-field">
                <p className="cz-field__label">Reflector</p>
                <div role="radiogroup" aria-label="Reflector" className="cz-swatches">
                  {REFLECTOR_FINISHES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={cfg.reflector === f.id}
                      onClick={() => set("reflector", f.id)}
                      style={{ "--chip": f.swatch } as CSSProperties}
                    >
                      <span className="cz-swatch cz-swatch--sphere" />
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <Choice label="Lens" options={LENSES} value={cfg.lens} onChange={(v) => set("lens", v)} />
              <Choice label="Mounting" options={MOUNTINGS} value={cfg.mounting} onChange={(v) => set("mounting", v)} />
            </>
          ) : null}

          {group === "tech" ? (
            <>
              <div className="cz-field">
                <p className="cz-field__label">LED chip</p>
                <div className="cz-opts">
                  <span className="cz-fixed">{CUSTOMISER.chip}</span>
                </div>
              </div>
              <div className="cz-field">
                <p className="cz-field__label">Driver and control</p>
                <div role="radiogroup" aria-label="Driver and control" className="cz-opts cz-opts--list">
                  {DRIVERS.map((d) => (
                    <button key={d} type="button" role="radio" aria-checked={cfg.driver === d} onClick={() => set("driver", d)}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>

        <div className="cz-reveal pre cz__foot">
          <p className="cz__sum" aria-live="polite">
            {describe(cfg)}
          </p>
          <button
            type="button"
            className="btn-lamp cz__enquire"
            data-enquire
            onClick={() =>
              openEnquiry({
                topic: `${CUSTOMISER.product}, configured`,
                message: `${CUSTOMISER.product}: ${describe(cfg)}.`,
              })
            }
          >
            Enquire for a project
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </button>
        </div>
      </div>

      <div ref={stage} className="cz__stage" data-gl={webgl ? "on" : "off"}>
        {webgl ? <AnatomyView /> : null}
        {webgl ? <canvas ref={mirror} className="cz__mirror" aria-hidden /> : null}
        {webgl ? (
          <div
            className="cz__drag absolute inset-0"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            aria-hidden
          />
        ) : null}

        <div ref={chipLabel} className="cz-chip" aria-hidden>
          <span className="cz-chip__dot" />
          <span className="cz-chip__line" />
          <span className="cz-chip__text">{CUSTOMISER.chip} COB</span>
        </div>

        <div role="radiogroup" aria-label="View" className="cz-reveal pre cz-view">
          <button type="button" role="radio" aria-checked={mode === "exploded"} onClick={() => show("exploded")}>
            Exploded
          </button>
          <button type="button" role="radio" aria-checked={mode === "installed"} onClick={() => show("installed")}>
            Installed
          </button>
        </div>

      </div>
    </section>
  );
}
