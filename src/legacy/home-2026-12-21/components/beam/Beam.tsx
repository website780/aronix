"use client";

import { useEffect, useId, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { BEAMS, ROOM, beamGeometry, beamVerdict, fmtM, type BeamId } from "@/legacy/home-2026-12-21/content/beam";
import { beamRuntime } from "@/legacy/home-2026-12-21/lib/beam-runtime";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { BeamView } from "@/legacy/home-2026-12-21/components/canvas/Stage";

const DEG = Math.PI / 180;

/**
 * Elevation drawing of the same set-up: wall, floor, ceiling, the fitting, the
 * beam and the painting, to scale. Redrawn from the two controls.
 */
function SectionDiagram({ ceiling, beam }: { ceiling: number; beam: number }) {
  const k = 17;
  const X = (m: number) => 16 + m * k;
  const Y = (m: number) => 128 - m * k;
  const { offset } = beamGeometry(ceiling, beam);
  const tilt = ROOM.tilt * DEG;
  const half = (beam / 2) * DEG;

  // where a ray at angle φ from vertical (toward the wall) lands
  const hit = (phi: number): [number, number] => {
    const s = Math.sin(phi);
    const c = Math.cos(phi);
    const yWall = s > 1e-4 ? ceiling - (offset * c) / s : -1;
    return yWall >= 0 ? [0, yWall] : [offset - (s * ceiling) / c, 0];
  };
  const outer = hit(tilt + half);
  const inner = hit(tilt - half);
  const poly: [number, number][] = [[offset, ceiling], outer];
  if (outer[0] === 0 && inner[1] === 0) poly.push([0, 0]);
  poly.push(inner);
  const pts = poly.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ");

  return (
    <svg viewBox="0 0 128 140" className="b-diagram" aria-hidden>
      {/* beam */}
      <polygon points={pts} className="b-diagram__beam" />
      <line x1={X(offset)} y1={Y(ceiling)} x2={X(0)} y2={Y(ROOM.aim)} className="b-diagram__axis" />
      {/* room */}
      <path d={`M${X(0)} ${Y(ceiling)}V${Y(0)}H94`} className="b-diagram__room" />
      <line x1={X(0)} y1={Y(ceiling)} x2={94} y2={Y(ceiling)} className="b-diagram__room" />
      {/* painting */}
      <rect x={X(0)} y={Y(ROOM.aim + ROOM.art.h / 2)} width={3} height={ROOM.art.h * k} className="b-diagram__art" />
      {/* fitting */}
      <rect x={X(offset) - 3} y={Y(ceiling) - 0.5} width={6} height={2.5} className="b-diagram__fit" />
      {/* ceiling height */}
      <path d={`M102 ${Y(0)}V${Y(ceiling)}M99 ${Y(0)}H105M99 ${Y(ceiling)}H105`} className="b-diagram__dim" />
      <text x={107} y={(Y(0) + Y(ceiling)) / 2} className="b-diagram__text" dominantBaseline="middle">
        {ceiling.toFixed(1)} m
      </text>
    </svg>
  );
}

/**
 * Chapter 03 — Beam is the brushstroke. A normal-height section: the fitting
 * switches on as it arrives, then the visitor picks the beam and the ceiling
 * height and watches the pool on the painting change, with the numbers.
 */
export function Beam() {
  const root = useRef<HTMLElement>(null);
  const dimLine = useRef<SVGGElement>(null);
  const dimLabel = useRef<HTMLSpanElement>(null);
  const webgl = useLight((s) => s.webgl);
  const [beam, setBeam] = useState<BeamId>(ROOM.initialBeam);
  const [ceiling, setCeiling] = useState(ROOM.ceiling.initial);
  const ceilingId = useId();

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
  const pct = ((ceiling - ROOM.ceiling.min) / (ROOM.ceiling.max - ROOM.ceiling.min)) * 100;

  return (
    <section ref={root} id="beam" aria-labelledby="beam-title" className="beam relative">
      {/* 3D stage */}
      <div className="b-stage">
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

      {/* copy + controls */}
      <div className="b-copy">
        <div className="b-intro">
          <h2 id="beam-title" className="display text-[clamp(2.3rem,3.8vw,3.6rem)]">
            <span className="ln"><span>The beam is</span></span>
            <span className="ln"><span className="text-bone/55">the brushstroke.</span></span>
          </h2>
        </div>

        <p className="b-reveal b-sub pre mt-5 max-w-md text-[15px] font-light leading-relaxed text-bone/70">
          Specify the beam before the ceiling is cut. The same Pinnacle COB, tilted {ROOM.tilt}° at a painting: choose an
          optic and a ceiling height to see the pool of light and the numbers for that layout.
        </p>

        <div role="radiogroup" aria-label="Beam angle" className="b-reveal pre b-beams mt-7">
          {BEAMS.map((b) => (
            <button
              key={b.deg}
              type="button"
              role="radio"
              aria-checked={beam === b.deg}
              className="b-beam"
              onClick={() => setBeam(b.deg)}
              title={b.use}
            >
              <span className="b-beam__deg">{b.deg}°</span>
              <span className="b-beam__name">{b.name}</span>
            </button>
          ))}
        </div>

        <div className="b-reveal b-ctl pre mt-6 max-w-md">
          <div className="flex items-baseline justify-between">
            <label htmlFor={ceilingId} className="eyebrow !text-[10px]">
              Ceiling height
            </label>
            <span className="readout">{ceiling.toFixed(1)} m</span>
          </div>
          <input
            id={ceilingId}
            type="range"
            min={ROOM.ceiling.min}
            max={ROOM.ceiling.max}
            step={ROOM.ceiling.step}
            value={ceiling}
            onChange={(e) => setCeiling(Number(e.target.value))}
            className="range"
            style={{ ["--val" as string]: `${pct}%` }}
          />
        </div>

        <div className="b-reveal pre b-result mt-5">
          <div aria-live="polite">
            <p className="eyebrow !text-[10px]">Beam at the painting</p>
            <p className="mt-2 text-[34px] font-extralight leading-none tracking-[-0.02em] text-bone">
              Ø {fmtM(geo.diameter)}
            </p>
            <p className="mt-2 text-[12px] tracking-[0.04em] text-bone/55">
              Throw {fmtM(geo.throwD)} · {ROOM.tilt}° tilt · {BEAMS.find((b) => b.deg === beam)?.name}
            </p>
            <p className="mt-4 text-[14px] text-bone">{verdict.label}</p>
            <p className="mt-1 text-[13px] font-light leading-relaxed text-bone/60">{verdict.body}</p>
          </div>
          <SectionDiagram ceiling={ceiling} beam={beam} />
        </div>

        <p className="b-reveal b-note pre mt-4 max-w-md text-[11px] leading-relaxed text-bone/40">
          Beam angle is where the light falls to half its centre brightness. Ø is measured across the beam at the centre of a{" "}
          {Math.round(ROOM.art.w * 100)} × {Math.round(ROOM.art.h * 100)} cm canvas hung at {ROOM.aim} m.
        </p>
      </div>
    </section>
  );
}
