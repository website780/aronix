"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { BEAMS, ROOM, beamGeometry, beamVerdict, fmtM, type BeamId } from "@/content/beam";
import { beamRuntime } from "@/lib/beam-runtime";
import { useLight } from "@/lib/light-store";
import { BeamView } from "@/components/canvas/Stage";
import { Choice, Slide } from "@/components/ui/Fields";

/**
 * The beam (dark, 3D, not pinned; on the Architecture page): the fitting comes
 * on as the section arrives, then the visitor picks the optic and the ceiling
 * height and watches the pool on the painting change, with its numbers.
 */
export function Beam() {
  const root = useRef<HTMLElement>(null);
  const dimLine = useRef<SVGGElement>(null);
  const dimLabel = useRef<HTMLSpanElement>(null);
  const webgl = useLight((s) => s.webgl);
  const [beam, setBeam] = useState<BeamId>(ROOM.initialBeam);
  const [ceiling, setCeiling] = useState(ROOM.ceiling.initial);

  useEffect(() => {
    const rt = beamRuntime;
    rt.dimLine = dimLine.current;
    rt.dimLabel = dimLabel.current;
    return () => {
      rt.dimLine = null;
      rt.dimLabel = null;
    };
  }, []);
  useEffect(() => {
    beamRuntime.beam = beam;
    beamRuntime.ceiling = ceiling;
  }, [beam, ceiling]);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const rt = beamRuntime;

      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => useLight.getState().setViewVisible("beam", self.isActive),
      });

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        rt.ignite = 1;
        gsap.set(".b-intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".b-reveal", { autoAlpha: 1 });
        return;
      }

      ScrollTrigger.create({
        trigger: section,
        start: "top 62%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".b-intro .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" });
          gsap.fromTo(".b-reveal", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out", delay: 0.3 });
          gsap.to(rt, { ignite: 1, duration: 1.8, delay: 0.45, ease: "power2.inOut", overwrite: "auto" });
        },
      });

      return () => {
        rt.ignite = 0;
      };
    },
    { scope: root },
  );

  const geo = beamGeometry(ceiling, beam);
  const verdict = beamVerdict(geo.diameter);

  return (
    <section ref={root} id="beam" aria-labelledby="beam-title" className="lab beam">
      {/* 3D stage */}
      <div className="lab__stage">
        {webgl ? <BeamView /> : null}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <svg className="b-dim">
            <g ref={dimLine}>
              <path className="b-dim__ext" />
              <path className="b-dim__line" />
            </g>
          </svg>
          <span ref={dimLabel} className="b-dim__label" />
        </div>
      </div>

      <div className="lab__copy">
        <h2 id="beam-title" className="f-title b-intro">
          <span className="ln"><span>The beam is the brushstroke.</span></span>
        </h2>
        <p className="b-reveal lab__lede pre">
          One Pinnacle COB, tilted {ROOM.tilt}° at a painting. Choose an optic and a ceiling height to see the pool it makes.
        </p>
        <div className="b-reveal lab__fields pre">
          <Choice label="Beam angle" options={BEAMS.map((b) => b.deg)} value={beam} onChange={setBeam} format={(b) => `${b}°`} />
          <Slide label="Ceiling height" min={ROOM.ceiling.min} max={ROOM.ceiling.max} step={ROOM.ceiling.step} value={ceiling} onChange={setCeiling} format={(c) => `${c.toFixed(1)} m`} />
        </div>
        <div className="b-reveal lab__result pre" aria-live="polite">
          <p className="lab__verdict">{verdict.label}</p>
          <p>{verdict.body}</p>
          <dl>
            <div>
              <dt>Beam at the painting</dt>
              <dd>Ø {fmtM(geo.diameter)}</dd>
            </div>
            <div>
              <dt>Throw</dt>
              <dd>{fmtM(geo.throwD)}</dd>
            </div>
          </dl>
        </div>
        <p className="b-reveal lab__note pre">
          Beam angle is where the light falls to half its centre brightness. The canvas is {Math.round(ROOM.art.w * 100)} ×{" "}
          {Math.round(ROOM.art.h * 100)} cm, hung at {ROOM.aim} m.
        </p>
      </div>
    </section>
  );
}
