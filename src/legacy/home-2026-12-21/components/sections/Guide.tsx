"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useReveal } from "@/legacy/home-2026-12-21/lib/useReveal";
import { kelvinToSrgb } from "@/legacy/home-2026-12-21/lib/kelvin";
import { GUIDE, type GuideTopic } from "@/legacy/home-2026-12-21/content/homepage";

type Topic = GuideTopic["id"];
type Cri = 95 | 90 | 80;
type Optic = "deep" | "flush";
type Beam = 15 | 36 | 55;
type Layer = "ambient" | "accent" | "task";

const K_MIN = 2200;
const K_MAX = 5000;
const css = (k: number) => {
  const [r, g, b] = kelvinToSrgb(k);
  return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;
};
const TRACK = `linear-gradient(90deg, ${[2200, 2700, 3000, 3500, 4000, 5000]
  .map((k) => `${css(k)} ${((k - K_MIN) / (K_MAX - K_MIN)) * 100}%`)
  .join(", ")})`;
/** the catalogue's own bands (Indoor, p. 8) */
const band = (k: number) =>
  k <= 2700 ? "Lounges and fine dining" : k < 3500 ? "Premium retail and art walls" : "Kitchens and workspaces";

const CRI_NOTE: Record<Cri, string> = {
  95: "Stone, wood, fabric and skin stay true.",
  90: "Close to true, for most spaces.",
  80: "Colour flattens; reds and skin lose warmth.",
};
const OPTIC_NOTE: Record<Optic, string> = {
  deep: "The source sits above the cut-off, out of the sight line.",
  flush: "The bright source sits right in the sight line.",
};
const BEAM_NOTE: Record<Beam, string> = {
  15: "Narrow, for drama and texture.",
  36: "Medium, for balanced accent.",
  55: "Wide, for soft ambience.",
};
const LAYERS: { id: Layer; label: string; note: string }[] = [
  { id: "ambient", label: "Ambient", note: "comfort" },
  { id: "accent", label: "Accent", note: "meaning" },
  { id: "task", label: "Task", note: "clarity" },
];

/** samples on the table, and how far each colour rendering index flattens them */
const MATS = [
  { name: "Stone", c: [184, 173, 156] },
  { name: "Wood", c: [154, 100, 60] },
  { name: "Fabric", c: [146, 40, 58] },
  { name: "Skin", c: [208, 150, 118] },
] as const;
const SAT: Record<Cri, number> = { 95: 1, 90: 0.78, 80: 0.48 };
const tone = (c: readonly number[], s: number) => {
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return `rgb(${c.map((v) => Math.round(l + (v - l) * s)).join(" ")})`;
};

/** the drawing is 800 × 480; the downlight over the table sits at (430, 60) */
const at = (x: number, y: number): CSSProperties => ({ left: `${x / 8}%`, top: `${y / 4.8}%` });

/**
 * The specifier's guide: the five principles from the front of the Indoor
 * catalogue, tried on one drawing. Open a principle and its control changes
 * the light in a section through a room: its colour temperature, how true the
 * samples on the table read, whether the source glares, the beam, and which
 * layers are on. The readout under the drawing is the spec so far.
 */
export function Guide() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  const [topic, setTopic] = useState<Topic>("kelvin");
  const [k, setK] = useState(3000);
  const [cri, setCri] = useState<Cri>(95);
  const [optic, setOptic] = useState<Optic>("deep");
  const [beam, setBeam] = useState<Beam>(36);
  const [on, setOn] = useState<Record<Layer, boolean>>({ ambient: true, accent: true, task: true });

  const spread = Math.tan(((beam / 2) * Math.PI) / 180);
  const punch = beam === 15 ? 1 : beam === 36 ? 0.78 : 0.6;
  const count = LAYERS.filter((l) => on[l.id]).length;

  const control = (id: Topic) => {
    switch (id) {
      case "kelvin":
        return (
          <div className="gl-ctl">
            <p className="gl-val">
              {k} K<span>{band(k)}</span>
            </p>
            <input
              type="range"
              className="gl-range"
              min={K_MIN}
              max={K_MAX}
              step={100}
              value={k}
              onChange={(e) => setK(+e.target.value)}
              aria-label="Colour temperature"
              aria-valuetext={`${k} kelvin, ${band(k)}`}
              style={{ "--track": TRACK } as CSSProperties}
            />
            <div className="gl-ticks" aria-hidden>
              {[2200, 2700, 3000, 4000, 5000].map((t) => (
                <span key={t} style={{ left: `${((t - K_MIN) / (K_MAX - K_MIN)) * 100}%` }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        );
      case "cri":
        return (
          <div className="gl-ctl">
            <Segs
              label="Colour rendering index"
              value={cri}
              onChange={setCri}
              options={[
                { v: 95, label: "CRI 95" },
                { v: 90, label: "CRI 90" },
                { v: 80, label: "CRI 80" },
              ]}
            />
            <p className="gl-cap">
              {CRI_NOTE[cri]} On the table, left to right: {MATS.map((m) => m.name.toLowerCase()).join(", ")}.
            </p>
          </div>
        );
      case "glare":
        return (
          <div className="gl-ctl">
            <Segs
              label="Optic"
              value={optic}
              onChange={setOptic}
              options={[
                { v: "deep", label: "Deep recess" },
                { v: "flush", label: "Flush source" },
              ]}
            />
            <p className="gl-cap">{OPTIC_NOTE[optic]}</p>
          </div>
        );
      case "beam":
        return (
          <div className="gl-ctl">
            <Segs
              label="Beam angle"
              value={beam}
              onChange={setBeam}
              options={[
                { v: 15, label: "15°" },
                { v: 36, label: "36°" },
                { v: 55, label: "55°" },
              ]}
            />
            <p className="gl-cap">{BEAM_NOTE[beam]}</p>
          </div>
        );
      case "layers":
        return (
          <div className="gl-ctl">
            <div className="gl-segs" role="group" aria-label="Layers of light">
              {LAYERS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className="gl-seg"
                  aria-pressed={on[l.id]}
                  onClick={() => setOn((s) => ({ ...s, [l.id]: !s[l.id] }))}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <p className="gl-cap">
              {count === 0
                ? "All three off. Switch a layer back on."
                : LAYERS.filter((l) => on[l.id])
                    .map((l) => `${l.label.toLowerCase()} for ${l.note}`)
                    .join(", ")
                    .replace(/^./, (c) => c.toUpperCase()) + "."}
            </p>
          </div>
        );
    }
  };

  return (
    <section ref={root} id="guide" aria-labelledby="guide-title" className="guide surface-white">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="g-head">
          <h2 id="guide-title" className="g-title">
            <span className="ln"><span>A short guide</span></span>
            <span className="ln"><span className="text-fg/45">to specifying light.</span></span>
          </h2>
          <div className="g-intro">
            <p className="pre" data-reveal>
              Five principles from the front of our Indoor catalogue. Open each one and try it on the drawing: the
              room changes with it.
            </p>
            <a href="#contact" className="link-arrow pre" data-reveal>
              Get the catalogue
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </a>
          </div>
        </div>

        <div className="gl-body">
          <figure
            className="gl-stage pre"
            data-reveal
            data-topic={topic}
            data-optic={optic}
            style={{ "--k": css(k) } as CSSProperties}
          >
            <div className="gl-draw">
              <Drawing spread={spread} punch={punch} cri={cri} on={on} optic={optic} />

              <span className="gl-note" data-for="glare" style={at(110, 318)}>
                Seated eye
              </span>
              <span className="gl-note" data-for="glare" style={optic === "deep" ? at(232, 398) : at(500, 72)}>
                {optic === "deep" ? "Cut-off" : "Glare"}
              </span>
              <span className="gl-note" data-for="beam" style={at(430, 452)}>
                {beam}°
              </span>
              {LAYERS.map((l, i) => (
                <span
                  key={l.id}
                  className="gl-note"
                  data-for="layers"
                  data-off={!on[l.id] || undefined}
                  style={i === 2 ? at(430, 452) : at([180, 600][i], 84)}
                >
                  {l.label}
                </span>
              ))}
            </div>

            <figcaption className="gl-spec">
              <span data-on={topic === "kelvin" || undefined}>
                <em>Colour</em>
                {k} K
              </span>
              <span data-on={topic === "cri" || undefined}>
                <em>Rendering</em>CRI {cri}
              </span>
              <span data-on={topic === "glare" || undefined}>
                <em>Optic</em>
                {optic === "deep" ? "Deep recess" : "Flush"}
              </span>
              <span data-on={topic === "beam" || undefined}>
                <em>Beam</em>
                {beam}°
              </span>
              <span data-on={topic === "layers" || undefined}>
                <em>Layers</em>
                {count} of 3
              </span>
            </figcaption>
          </figure>

          <ul className="gl-list">
            {GUIDE.map((t) => {
              const open = t.id === topic;
              return (
                <li key={t.id} className="gl-item pre" data-reveal data-open={open || undefined}>
                  <h3>
                    <button
                      type="button"
                      id={`gl-tab-${t.id}`}
                      className="gl-tab"
                      aria-expanded={open}
                      aria-controls={`gl-panel-${t.id}`}
                      onClick={() => setTopic(t.id)}
                    >
                      <span>{t.title}</span>
                      <i aria-hidden />
                    </button>
                  </h3>
                  <div
                    id={`gl-panel-${t.id}`}
                    role="region"
                    aria-labelledby={`gl-tab-${t.id}`}
                    className="gl-panel"
                    inert={!open}
                  >
                    <div className="gl-panel__in">
                      <p className="gl-body-text">{t.body}</p>
                      {control(t.id)}
                      <p className="gl-ref">Indoor catalogue, {t.pages}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** a row of choices that behaves as one radio group (arrow keys move it) */
function Segs<T extends string | number>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { v: T; label: string }[];
}) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = options.findIndex((o) => o.v === value);
    const next = (i + step + options.length) % options.length;
    onChange(options[next].v);
    e.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };
  return (
    <div className="gl-segs" role="radiogroup" aria-label={label} onKeyDown={onKey}>
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="radio"
          aria-checked={o.v === value}
          tabIndex={o.v === value ? 0 : -1}
          className="gl-seg"
          onClick={() => onChange(o.v)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * A section through a room: ceiling, floor, a picture on the back wall, a
 * table with four material samples. Three luminaires: a linear profile for
 * ambient light, a wall washer on the picture (accent) and a recessed
 * downlight over the table (task), whose optic and beam the guide changes.
 */
function Drawing({
  spread,
  punch,
  cri,
  on,
  optic,
}: {
  spread: number;
  punch: number;
  cri: Cri;
  on: Record<Layer, boolean>;
  optic: Optic;
}) {
  return (
    <svg viewBox="0 0 800 480" className="gl-svg" role="img" aria-label="A section through a room lit by three luminaires">
      <defs>
        <clipPath id="gl-room">
          <rect x="20" y="60" width="760" height="380" />
        </clipPath>
        <clipPath id="gl-top">
          <rect x="330" y="300" width="200" height="27" />
        </clipPath>
        <linearGradient id="gl-amb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--k)", stopOpacity: 0.26 }} />
          <stop offset="1" style={{ stopColor: "var(--k)", stopOpacity: 0.05 }} />
        </linearGradient>
        <radialGradient id="gl-wash" cx="0.5" cy="0" r="0.5" fx="0.5" fy="0">
          <stop offset="0" style={{ stopColor: "var(--k)", stopOpacity: 0.6 }} />
          <stop offset="0.7" style={{ stopColor: "var(--k)", stopOpacity: 0.1 }} />
          <stop offset="1" style={{ stopColor: "var(--k)", stopOpacity: 0 }} />
        </radialGradient>
        <linearGradient id="gl-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--k)", stopOpacity: 0.62 }} />
          <stop offset="1" style={{ stopColor: "var(--k)", stopOpacity: 0.08 }} />
        </linearGradient>
        <radialGradient id="gl-pool">
          <stop offset="0" style={{ stopColor: "var(--k)", stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: "var(--k)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>

      {/* light first, so the drawing sits on top of it */}
      <g clipPath="url(#gl-room)">
        <rect className="gl-light" x="20" y="60" width="760" height="380" fill="url(#gl-amb)" style={{ opacity: on.ambient ? 1 : 0 }} />
        <rect className="gl-light" x="440" y="60" width="320" height="600" fill="url(#gl-wash)" style={{ opacity: on.accent ? 1 : 0 }} />
        <g className="gl-beam" style={{ transform: `scaleX(${spread})`, opacity: on.task ? punch : 0 }}>
          <polygon points="430,60 50,440 810,440" fill="url(#gl-cone)" />
          <ellipse cx="430" cy="440" rx="380" ry="12" fill="url(#gl-pool)" />
          <path d="M430 60 L50 440 M430 60 L810 440" className="gl-edge" vectorEffect="non-scaling-stroke" />
        </g>
      </g>

      {/* the room */}
      <g className="gl-line">
        <path d="M20 44 H780" strokeOpacity="0.14" />
        <path d="M20 60 H780 M20 440 H780" />
        <path d="M20 44 V440 M780 44 V440" strokeOpacity="0.14" />
      </g>

      {/* the picture on the back wall */}
      <g className="gl-art" style={{ opacity: on.accent ? 1 : 0.32 }}>
        <rect x="548" y="168" width="134" height="100" className="gl-frame" />
        <rect x="556" y="176" width="70" height="84" fill="#4f5f68" />
        <rect x="626" y="176" width="48" height="84" fill="#a88262" />
        <rect x="604" y="214" width="44" height="26" fill="#c9b9a0" />
      </g>

      {/* the table and its samples */}
      <g className="gl-mats" style={{ opacity: on.task ? 1 : 0.3 }}>
        {MATS.map((m, i) => (
          <rect key={m.name} x={361 + i * 36} y="302" width="30" height="24" style={{ fill: tone(m.c, SAT[cri]) }} />
        ))}
      </g>
      <g clipPath="url(#gl-top)">
        <rect
          className="gl-beam gl-lit"
          x="164"
          y="326"
          width="532"
          height="2"
          style={{ transform: `scaleX(${spread})`, opacity: on.task ? 1 : 0 }}
        />
      </g>
      <g className="gl-line">
        <path d="M330 328 H530 M350 328 V440 M510 328 V440" />
      </g>

      {/* ambient: a linear profile; accent: a wall washer */}
      <rect x="70" y="58" width="220" height="3" className="gl-src" style={{ opacity: on.ambient ? 1 : 0.15 }} />
      <rect x="588" y="58" width="24" height="5" className="gl-src" style={{ opacity: on.accent ? 1 : 0.15 }} />

      {/* task: the downlight over the table, deep-recessed or flush */}
      <path d="M413 60 H447" stroke="#0b0a09" strokeWidth="3" />
      <g className="gl-optic" data-show={optic === "deep" || undefined}>
        <path d="M413 60 L419 30 H441 L447 60" fill="#000" className="gl-housing" />
        <rect x="423" y="28" width="14" height="3" className="gl-src" style={{ opacity: on.task ? 1 : 0.15 }} />
      </g>
      <g className="gl-optic" data-show={optic === "flush" || undefined}>
        <path d="M410 60 H450" className="gl-trim" />
        <rect x="418" y="58" width="24" height="4" className="gl-src" style={{ opacity: on.task ? 1 : 0.15 }} />
        <g className="gl-flare" style={{ opacity: on.task ? 1 : 0 }}>
          <circle cx="430" cy="61" r="8" />
          <path d="M430 46 V40 M430 76 V84 M412 61 H404 M448 61 H456 M418 49 L413 44 M442 49 L447 44 M418 73 L413 78 M442 73 L447 78" />
        </g>
      </g>

      {/* glare: the eye, its line of sight and the cut-off */}
      <g className="gl-sight">
        <circle cx="110" cy="300" r="4" />
        {optic === "deep" ? (
          <>
            <path d="M110 300 L393 60" className="gl-sightline" />
            <path d="M393 60 L430 29" className="gl-sightline gl-sightline--hidden" />
            <path d="M430 29 L218 440 M430 29 L642 440" className="gl-cutoff" />
          </>
        ) : (
          <path d="M110 300 L430 61" className="gl-sightline" />
        )}
      </g>
    </svg>
  );
}
