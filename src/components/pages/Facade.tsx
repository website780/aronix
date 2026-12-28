"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useReveal } from "@/lib/useReveal";
import { FACADE, facadeVerdict, widthAt, type FacadeBeam } from "@/content/facade";
import { Choice, Slide } from "@/components/ui/Fields";
import { drawFacade, type FacadeView } from "./facade-draw";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * What a beam does to a building (the idea is ERCO's: show the difference, not
 * the number). Projectors stand at the foot of every pier; choose the beam and
 * the height of the façade, and the light, its width at the top and what it
 * makes of the wall follow. Drawn on a canvas, only when something changes.
 */
export function Facade() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<FacadeView>({ beam: FACADE.beam, height: FACADE.height.initial, on: 0 });
  const [beam, setBeam] = useState<FacadeBeam>(FACADE.beam);
  const [height, setHeight] = useState(FACADE.height.initial);
  useReveal(root);

  // the drawing follows its frame, and waits for the section to come near
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const size = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      drawFacade(el, view.current);
    });
    size.observe(el);
    return () => size.disconnect();
  }, []);

  // the projectors come on as the wall arrives
  useGSAP(
    () => {
      const el = canvas.current;
      if (!el) return;
      const v = view.current;
      const draw = () => drawFacade(el, v);
      if (still()) {
        v.on = 1;
        draw();
        return;
      }
      ScrollTrigger.create({
        trigger: root.current,
        start: "top 55%",
        once: true,
        onEnter: () => gsap.to(v, { on: 1, duration: 1.8, delay: 0.3, ease: "power2.inOut", onUpdate: draw }),
      });
      return () => {
        v.on = 0;
      };
    },
    { scope: root },
  );

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const v = view.current;
    const t = gsap.to(v, { beam, height, duration: still() ? 0 : 0.7, ease: "power2.out", onUpdate: () => drawFacade(el, v) });
    return () => {
      t.kill();
    };
  }, [beam, height]);

  const verdict = facadeVerdict(height, beam);
  return (
    <section ref={root} id="facade" aria-labelledby="facade-title" className="lab">
      <canvas ref={canvas} className="lab__stage" role="img" aria-label={`A ${height} metre façade at night, lit from the foot of every pier by ${beam}° beams`} />
      <div className="lab__copy">
        <h2 id="facade-title" className="f-title">
          <span className="ln"><span>One façade, four beams.</span></span>
        </h2>
        <p className="lab__lede pre" data-reveal>
          Spectra projectors at the foot of every pier, {FACADE.bay} m apart. Choose a beam and a height to see what the wall becomes.
        </p>
        <div className="lab__fields pre" data-reveal>
          <Choice label="Beam angle" options={FACADE.beams} value={beam} onChange={setBeam} format={(b) => `${b}°`} />
          <Slide label="Height of the façade" {...FACADE.height} value={height} onChange={setHeight} format={(h) => `${h} m`} />
        </div>
        <div className="lab__result pre" data-reveal aria-live="polite">
          <p className="lab__verdict">{verdict.label}</p>
          <p>{verdict.body}</p>
          <dl>
            <div>
              <dt>Beam at the top</dt>
              <dd>{widthAt(height, beam).toFixed(1)} m wide</dd>
            </div>
            <div>
              <dt>Spectra in {beam}°</dt>
              <dd>{FACADE.watts[beam]}</dd>
            </div>
          </dl>
        </div>
        <p className="lab__note pre" data-reveal>
          Drawn from the beam angle alone. Light levels for a real wall need a calculation.
        </p>
      </div>
    </section>
  );
}
