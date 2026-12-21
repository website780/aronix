"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { gsap } from "@/legacy/home-2026-12-21/lib/gsap";
import { useReveal } from "@/legacy/home-2026-12-21/lib/useReveal";
import { DONUT_SIZES, HEXAGON_SIZES } from "@/legacy/home-2026-12-21/content/made-to-size";
import { productDatasheet } from "@/legacy/home-2026-12-21/content/catalogue";
import { openEnquiry } from "@/legacy/home-2026-12-21/lib/enquire";

/*
 * Made to measure (paper): a configurator for the custom pieces. Every option is
 * from the Indoor 2026 datasheets (Customised Profile pp. 187–189, Donut Fitting
 * p. 183, Hexagon Fitting pp. 185–186); lengths are "made to size", so the
 * steppers only keep the drawing sensible. "Send this to Aronix" fills in the
 * enquiry form with the choices.
 */

type Shape = "rectangle" | "square" | "curve" | "ring" | "honeycomb";
type Config = {
  shape: Shape;
  profile: "35" | "50";
  mount: "suspended" | "recessed";
  diffuser: "imported" | "prismatic" | "german";
  white: "fixed" | "tunable";
  /** rectangle length, square side or curve run, in mm */
  length: number;
  /** rectangle width, in mm */
  width: number;
  /** index into DONUT_SIZES */
  ring: number;
  /** index into HEXAGON_SIZES */
  hex: number;
  /** hexagons in the cluster */
  count: number;
  panel: "solid" | "frame";
};

const START: Config = {
  shape: "rectangle",
  profile: "50",
  mount: "suspended",
  diffuser: "imported",
  white: "tunable",
  length: 2400,
  width: 1200,
  ring: 7,
  hex: 2,
  count: 5,
  panel: "solid",
};

const SHAPES: { id: Shape; label: string; product: string; sheet: string }[] = [
  { id: "rectangle", label: "Rectangle", product: "Customised Profile", sheet: "customised-profile" },
  { id: "square", label: "Square", product: "Customised Profile", sheet: "customised-profile" },
  { id: "curve", label: "Curve", product: "Customised Profile", sheet: "customised-profile" },
  { id: "ring", label: "Ring", product: "Donut Fitting", sheet: "donut-fitting" },
  { id: "honeycomb", label: "Honeycomb", product: "Hexagon Fitting", sheet: "hexagon-fitting" },
];

/* the diffusers the Indoor profile tables (pp. 177–182) list for the 35 and 50 mm profiles;
   honeycomb is "NA" on every profile there, so it isn't offered */
const DIFFUSER = { imported: "Imported", prismatic: "Prismatic, glareless", german: "German, high-efficiency" };
const isProfile = (s: Shape) => s === "rectangle" || s === "square" || s === "curve";
const mm = (n: number) => `${Math.round(n).toLocaleString("en-IN")} mm`;

/** the choices as a spec list: what the summary shows and the enquiry carries */
function describe(c: Config) {
  const shape = SHAPES.find((s) => s.id === c.shape)!;
  const rows: [string, string][] = [];
  if (c.shape === "rectangle" || c.shape === "square") {
    rows.push(["Format", `Suspended ${c.shape}`]);
    rows.push(["Size", `${mm(c.length).replace(" mm", "")} × ${mm(c.shape === "square" ? c.length : c.width)}`]);
    rows.push(["Profile", `${c.profile} × 75 mm aluminium`]);
  } else if (c.shape === "curve") {
    rows.push(["Format", c.mount === "recessed" ? "Recessed curve" : "Suspended curve"]);
    rows.push(["Run", mm(c.length)]);
    rows.push(["Profile", c.mount === "recessed" ? "50 × 35 mm, flush in the ceiling" : `${c.profile} × 75 mm aluminium`]);
  } else if (c.shape === "ring") {
    const [d, w] = DONUT_SIZES[c.ring];
    rows.push(["Format", "Suspended ring"], ["Diameter", `Ø ${mm(d)}`], ["Power", `${w} W`]);
  } else {
    const [s, w] = HEXAGON_SIZES[c.hex];
    rows.push(
      ["Format", c.panel === "solid" ? "Solid panels" : "Open frames"],
      ["Cluster", `${c.count} ${c.count === 1 ? "hexagon" : "hexagons"} of ${mm(s)}`],
      ["Power", `${w} W each`],
    );
  }
  if (isProfile(c.shape)) rows.push(["Diffuser", DIFFUSER[c.diffuser]], ["White", c.white === "tunable" ? "Tunable" : "Fixed"]);
  return { shape, rows };
}

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Measure() {
  const root = useRef<HTMLElement>(null);
  const [c, setC] = useState<Config>(START);
  const set = <K extends keyof Config>(k: K, v: Config[K]) => setC((p) => ({ ...p, [k]: v }));
  useReveal(root);

  // the drawing eases between sizes
  const target = {
    L: c.length,
    W: c.shape === "square" ? c.length : c.width,
    D: DONUT_SIZES[c.ring][0],
    S: HEXAGON_SIZES[c.hex][0],
  };
  const [view, setView] = useState(target);
  const shown = useRef(target);
  useEffect(() => {
    const o = { ...shown.current };
    const tw = gsap.to(o, {
      L: c.length,
      W: c.shape === "square" ? c.length : c.width,
      D: DONUT_SIZES[c.ring][0],
      S: HEXAGON_SIZES[c.hex][0],
      duration: still() ? 0 : 0.7,
      ease: "expo.out",
      onUpdate: () => {
        shown.current = { ...o };
        setView({ ...o });
      },
    });
    return () => {
      tw.kill();
    };
  }, [c.length, c.width, c.ring, c.hex, c.shape]);

  const { shape, rows } = describe(c);

  const send = () => {
    const message = [
      "Configured on the Aronix website:",
      shape.product,
      ...rows.map(([k, v]) => `${k}: ${v}`),
      "",
      "Where it's going, and how many: ",
    ].join("\n");
    openEnquiry({ topic: shape.product, message });
  };

  return (
    <section ref={root} id="custom" aria-labelledby="custom-title" className="measure surface-paper">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="m-head">
          <h2 id="custom-title" className="m-title">
            <span className="ln"><span>Made to measure.</span></span>
            <span className="ln"><span>Shaped to the room.</span></span>
          </h2>
          <p className="m-lede pre" data-reveal>
            Rectangles, squares and curves in aluminium profile, made to length; rings in eleven diameters; hexagons in
            five sizes. Choose one and size it: the drawing follows, and the enquiry fills itself in.
          </p>
        </div>

        <div className="mc-grid pre" data-reveal>
          {/* the drawing and the options; on narrow screens the drawing holds above the options, and lets go before the summary */}
          <div className="mc-build">
          <div className="mc-stage">
            <Drawing c={c} v={view} />
          </div>

          <div className="mc-opts">
            <div role="radiogroup" aria-label="Shape" className="mc-shapes">
              {SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={c.shape === s.id}
                  className="mc-shape"
                  onClick={() => set("shape", s.id)}
                >
                  <ShapeIcon id={s.id} />
                  <span>{s.label}</span>
                </button>
              ))}
            </div>

            {c.shape === "curve" ? (
              <Opt label="Mounting">
                <Seg
                  value={c.mount}
                  options={[
                    ["suspended", "Suspended"],
                    ["recessed", "Recessed"],
                  ]}
                  onChange={(v) => set("mount", v)}
                  label="Mounting"
                />
              </Opt>
            ) : null}

            {c.shape === "rectangle" ? (
              <>
                <Opt label="Length">
                  <Stepper value={c.length} min={600} max={12000} step={100} unit="mm" label="Length" onChange={(v) => set("length", v)} />
                </Opt>
                <Opt label="Width">
                  <Stepper value={c.width} min={300} max={6000} step={100} unit="mm" label="Width" onChange={(v) => set("width", v)} />
                </Opt>
              </>
            ) : null}
            {c.shape === "square" ? (
              <Opt label="Side">
                <Stepper value={c.length} min={300} max={6000} step={100} unit="mm" label="Side" onChange={(v) => set("length", v)} />
              </Opt>
            ) : null}
            {c.shape === "curve" ? (
              <Opt label="Run">
                <Stepper value={c.length} min={600} max={12000} step={100} unit="mm" label="Run" onChange={(v) => set("length", v)} />
              </Opt>
            ) : null}

            {isProfile(c.shape) && !(c.shape === "curve" && c.mount === "recessed") ? (
              <Opt label="Profile">
                <Seg
                  value={c.profile}
                  options={[
                    ["35", "35 × 75 mm"],
                    ["50", "50 × 75 mm"],
                  ]}
                  onChange={(v) => set("profile", v)}
                  label="Profile"
                />
              </Opt>
            ) : null}
            {c.shape === "curve" && c.mount === "recessed" ? (
              <Opt label="Profile">
                <p className="mc-note">50 × 35 mm, flush in the ceiling</p>
              </Opt>
            ) : null}

            {c.shape === "ring" ? (
              <Opt label="Diameter" wide>
                <Seg
                  value={String(c.ring)}
                  options={DONUT_SIZES.map(([d], i) => [String(i), String(d)] as [string, string])}
                  onChange={(v) => set("ring", Number(v))}
                  label="Diameter in millimetres"
                  dense
                />
              </Opt>
            ) : null}

            {c.shape === "honeycomb" ? (
              <>
                <Opt label="Hexagon" wide>
                  <Seg
                    value={String(c.hex)}
                    options={HEXAGON_SIZES.map(([s], i) => [String(i), `${s} mm`] as [string, string])}
                    onChange={(v) => set("hex", Number(v))}
                    label="Hexagon size"
                  />
                </Opt>
                <Opt label="Format">
                  <Seg
                    value={c.panel}
                    options={[
                      ["solid", "Solid panel"],
                      ["frame", "Open frame"],
                    ]}
                    onChange={(v) => set("panel", v)}
                    label="Format"
                  />
                </Opt>
                <Opt label="Cluster">
                  <Stepper value={c.count} min={1} max={7} step={1} unit={c.count === 1 ? "hexagon" : "hexagons"} label="Hexagons" onChange={(v) => set("count", v)} />
                </Opt>
              </>
            ) : null}

            {isProfile(c.shape) ? (
              <>
                <Opt label="White">
                  <Seg
                    value={c.white}
                    options={[
                      ["fixed", "Fixed"],
                      ["tunable", "Tunable"],
                    ]}
                    onChange={(v) => set("white", v)}
                    label="White"
                  />
                </Opt>
                <Opt label="Diffuser" wide>
                  <Seg
                    value={c.diffuser}
                    options={[
                      ["imported", "Imported"],
                      ["prismatic", "Prismatic"],
                      ["german", "German"],
                    ]}
                    onChange={(v) => set("diffuser", v)}
                    label="Diffuser"
                  />
                </Opt>
              </>
            ) : null}
          </div>
          </div>

          <div className="mc-sum" aria-live="polite">
            <p className="mc-sum__product">{shape.product}</p>
            <dl className="mc-sum__rows">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mc-sum__actions">
              <button type="button" className="btn-lamp mc-send" data-enquire onClick={send}>
                Send this to Aronix
              </button>
              <a
                href={productDatasheet(shape.sheet)}
                target="_blank"
                rel="noopener"
                className="link-arrow"
                aria-label={`${shape.product} datasheet, PDF, opens in a new tab`}
              >
                Datasheet
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M5 11l6-6M6 5h5v5" />
                </svg>
              </a>
            </div>
            <p className="mc-sum__note">Opens the enquiry with these choices filled in.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---- controls ------------------------------------------------------------ */

/** one option; `wide` ones (three or more chips) take the full row when the options pair up */
function Opt({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`mc-opt${wide ? " mc-opt--wide" : ""}`}>
      <p className="mc-opt__k">{label}</p>
      <div className="mc-opt__v">{children}</div>
    </div>
  );
}

function Seg<T extends string>({
  value,
  options,
  onChange,
  label,
  dense,
}: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  label: string;
  dense?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`mc-seg${dense ? " mc-seg--dense" : ""}`}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

function Stepper({
  value,
  min,
  max,
  step,
  unit,
  label,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  label: string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(String(value));
  }
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n / step) * step));
  return (
    <div className="mc-step">
      <button type="button" aria-label={`${label}: less`} onClick={() => onChange(clamp(value - step))} disabled={value <= min}>
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M4 8h8" />
        </svg>
      </button>
      <label htmlFor={id} className="sr-only">
        {label} ({unit})
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        value={text}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d]/g, "");
          setText(t);
          const n = Number(t);
          if (t && n >= min && n <= max) onChange(n);
        }}
        onBlur={() => {
          const n = clamp(Number(text) || value);
          setText(String(n));
          onChange(n);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            onChange(clamp(value + step));
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            onChange(clamp(value - step));
          }
        }}
        style={{ width: `calc(${Math.max(2, String(max).length)}ch + 18px)` }}
      />
      <span className="mc-step__unit">{unit}</span>
      <button type="button" aria-label={`${label}: more`} onClick={() => onChange(clamp(value + step))} disabled={value >= max}>
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M4 8h8M8 4v8" />
        </svg>
      </button>
    </div>
  );
}

function ShapeIcon({ id }: { id: Shape }) {
  const d = {
    rectangle: "M6 20 L30 20 L38 13 L14 13 Z",
    square: "M11 21 L25 21 L32 14 L18 14 Z",
    curve: "M4 18 C12 8 18 26 26 16 S36 12 40 14",
    ring: "M8 16 a14 5 0 1 0 28 0 a14 5 0 1 0 -28 0",
    honeycomb: "M8 14 l3-3 h5 l3 3 l-3 3 h-5 Z M19 14 l3-3 h5 l3 3 l-3 3 h-5 Z M13.5 20 l3-3 h5 l3 3 l-3 3 h-5 Z",
  }[id];
  return (
    <svg viewBox="0 0 44 30" className="mc-shape__icon" aria-hidden>
      <path d="M2 4 H42" className="mc-shape__ceil" />
      <path d={d} />
    </svg>
  );
}

/* ---- the drawing ----------------------------------------------------------- */

const VW = 640;
const VH = 380;
const CEIL = 40;
const CX = VW / 2;
type Pt = [number, number];
const poly = (ps: Pt[]) => `M${ps.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z`;
const line = (ps: Pt[]) => `M${ps.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")}`;
const wire = ([x, y]: Pt) => `M${x.toFixed(1)} ${CEIL} V${y.toFixed(1)}`;

function Dim({ a, b, label, side = "below" }: { a: Pt; b: Pt; label: string; side?: "below" | "right" }) {
  const [x1, y1] = a;
  const [x2, y2] = b;
  const tick = (x: number, y: number) => (side === "below" ? `M${x} ${y - 5} V${y + 5}` : `M${x - 5} ${y} H${x + 5}`);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return (
    <g className="mc-dim">
      <path d={`M${x1} ${y1} L${x2} ${y2} ${tick(x1, y1)} ${tick(x2, y2)}`} />
      <text
        x={side === "below" ? mx : mx + 12}
        y={side === "below" ? my + 18 : my + 4}
        textAnchor={side === "below" ? "middle" : "start"}
      >
        {label}
      </text>
    </g>
  );
}

function Pool({ cx, cy, rx, id }: { cx: number; cy: number; rx: number; id: string }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={Math.max(12, rx * 0.07)} fill={`url(#${id})`} className="mc-pool" />;
}

function Drawing({ c, v }: { c: Config; v: { L: number; W: number; D: number; S: number } }) {
  const glow = `mc-glow-${useId().replace(/:/g, "")}`;
  const { rows, shape } = describe(c);
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className="mc-draw" role="img" aria-label={`${shape.product}: ${rows.map((r) => r[1]).join(", ")}`}>
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="rgb(255 178 104)" stopOpacity="0.55" />
          <stop offset="1" stopColor="rgb(255 178 104)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path className="mc-ceil" d={`M16 ${CEIL} H${VW - 16}`} />
      <g key={c.shape + (c.shape === "curve" ? c.mount : "")} className="mc-in">
        {c.shape === "rectangle" || c.shape === "square" ? (
          <Frame L={v.L} W={v.W} profile={Number(c.profile)} glow={glow} />
        ) : c.shape === "curve" ? (
          <Curve run={v.L} recessed={c.mount === "recessed"} profile={Number(c.profile)} glow={glow} />
        ) : c.shape === "ring" ? (
          <Ring D={v.D} glow={glow} />
        ) : (
          <Honeycomb S={v.S} n={c.count} solid={c.panel === "solid"} glow={glow} />
        )}
      </g>
    </svg>
  );
}

/** a rectangle or square of profile, suspended; seen from a little above */
function Frame({ L, W, profile, glow }: { L: number; W: number; profile: number; glow: string }) {
  const kx = 0.55;
  const ky = 0.32;
  const s = Math.min(0.2, 470 / (L + W * kx), 150 / (W * ky + 1));
  const total = (L + W * kx) * s;
  const x0 = CX - total / 2;
  const yb = 250;
  const t = profile === 50 ? 7 : 5;
  const at = (u: number, w: number, lift = 0): Pt => [x0 + u * s + w * s * kx, yb - w * s * ky - lift];
  const p = Math.max(profile, 6 / s);
  const outer = (lift: number) => [at(0, 0, lift), at(L, 0, lift), at(L, W, lift), at(0, W, lift)];
  const inner = (lift: number) => [at(p, p, lift), at(L - p, p, lift), at(L - p, W - p, lift), at(p, W - p, lift)];
  const top = outer(t);
  const hang: Pt[] = [at(p, W - p, t), at(L - p, W - p, t), at(p, p, t), at(L - p, p, t)];
  return (
    <>
      <Pool cx={CX} cy={yb + 76} rx={total * 0.55 + 30} id={glow} />
      <path className="mc-wire" d={hang.map(wire).join(" ")} />
      <path className="mc-body" d={`${poly(top)} ${poly(inner(t))}`} fillRule="evenodd" />
      <path className="mc-edge" d={`${line([top[0], at(0, 0)])} ${line([top[1], at(L, 0)])} ${line([top[2], at(L, W)])}`} />
      <path className="mc-lit" d={line([at(0, 0), at(L, 0), at(L, W)])} />
      <Dim a={[at(0, 0)[0], yb + 34]} b={[at(L, 0)[0], yb + 34]} label={mm(L)} />
      <Dim a={[at(L, 0)[0] + 16, at(L, 0)[1]]} b={[at(L, W)[0] + 16, at(L, W)[1]]} label={mm(W)} side="right" />
    </>
  );
}

const bez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};

/** the profile bent to a curve: hung on wires, or set flush into the ceiling */
function Curve({ run, recessed, profile, glow }: { run: number; recessed: boolean; profile: number; glow: string }) {
  const s = Math.min(0.2, 500 / run);
  const w = run * s;
  const x0 = CX - w / 2;
  const x1 = CX + w / 2;
  if (recessed) {
    // the ceiling as a plane seen from below, the curve let into it
    const y0 = 104;
    const a = Math.min(34, 10 + w * 0.06);
    const p0: Pt = [x0, y0];
    const p1: Pt = [x0 + w * 0.33, y0 - a];
    const p2: Pt = [x0 + w * 0.66, y0 + a];
    const p3: Pt = [x1, y0];
    const d = `M${p0[0]} ${p0[1]} C${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]} ${p3[0]} ${p3[1]}`;
    return (
      <>
        <path className="mc-plane" d={poly([[60, CEIL], [VW - 60, CEIL], [VW - 16, 168], [16, 168]])} />
        <Pool cx={CX} cy={300} rx={w * 0.55 + 40} id={glow} />
        <path className="mc-slot" d={d} />
        <path className="mc-lit mc-lit--wide" d={d} />
        <Dim a={[x0, 196]} b={[x1, 196]} label={`${mm(run)} run`} />
      </>
    );
  }
  const y0 = 190;
  const a = Math.min(60, 16 + w * 0.1);
  const p0: Pt = [x0, y0];
  const p1: Pt = [x0 + w * 0.33, y0 - a];
  const p2: Pt = [x0 + w * 0.66, y0 + a];
  const p3: Pt = [x1, y0];
  const d = `M${p0[0]} ${p0[1]} C${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]} ${p3[0]} ${p3[1]}`;
  const hang = [0.1, 0.5, 0.9].map((t) => bez(p0, p1, p2, p3, t));
  return (
    <>
      <Pool cx={CX} cy={y0 + 100} rx={w * 0.55 + 30} id={glow} />
      <path className="mc-wire" d={hang.map(([x, y]) => wire([x, y - (profile === 50 ? 4 : 3)])).join(" ")} />
      <path className="mc-tube" d={d} strokeWidth={profile === 50 ? 7 : 5} />
      <path className="mc-lit" d={d} transform={`translate(0 ${profile === 50 ? 4 : 3})`} />
      <Dim a={[x0, y0 + a * 0.5 + 44]} b={[x1, y0 + a * 0.5 + 44]} label={`${mm(run)} run`} />
    </>
  );
}

/** the Donut: a suspended ring, lit on its underside, drawn to one scale for all eleven sizes */
function Ring({ D, glow }: { D: number; glow: string }) {
  const s = 0.2;
  const rx = (D / 2) * s;
  const ry = rx * 0.2;
  const cy = 176;
  const body = 9;
  const top = cy - body;
  const wx = rx * 0.7;
  return (
    <>
      <Pool cx={CX} cy={cy + 118} rx={rx * 1.15 + 30} id={glow} />
      <path className="mc-wire" d={`${wire([CX - wx, top - ry * 0.72])} ${wire([CX + wx, top - ry * 0.72])} ${wire([CX, top - ry])}`} />
      <ellipse className="mc-body" cx={CX} cy={top} rx={rx} ry={ry} />
      <ellipse className="mc-edge" cx={CX} cy={top} rx={Math.max(rx - 9, 2)} ry={Math.max(rx - 9, 2) * 0.2} />
      <path className="mc-edge" d={`M${CX - rx} ${top} V${cy} M${CX + rx} ${top} V${cy}`} />
      <path className="mc-lit" d={`M${CX - rx} ${cy} A${rx} ${ry} 0 0 0 ${CX + rx} ${cy}`} />
      <Dim a={[CX - rx, cy + ry + 40]} b={[CX + rx, cy + ry + 40]} label={`Ø ${mm(D)}`} />
    </>
  );
}

/** hexagons, flat-topped, in a cluster: the order they're added in */
const CELLS: Pt[] = [
  [0, 0],
  [1, 0],
  [-1, 1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [0, 1],
];

function Honeycomb({ S, n, solid, glow }: { S: number; n: number; solid: boolean; glow: string }) {
  const R = S / 2; // centre to corner, mm
  const k = 0.42; // seen from a little below the ceiling: depth squashed
  const cells = CELLS.slice(0, n).map(([q, r]) => [1.5 * R * q, Math.sqrt(3) * R * (r + q / 2)] as Pt);
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const wMM = Math.max(...xs) - Math.min(...xs) + 2 * R;
  const hMM = (Math.max(...ys) - Math.min(...ys) + Math.sqrt(3) * R) * k;
  const s = Math.min(0.2, 470 / wMM, 150 / hMM);
  const ox = CX - ((Math.max(...xs) + Math.min(...xs)) / 2) * s;
  const oy = 190 - ((Math.max(...ys) + Math.min(...ys)) / 2) * s * k;
  const t = 6;
  const hexAt = ([x, y]: Pt, r: number, lift = 0): Pt[] =>
    [0, 60, 120, 180, 240, 300].map((deg) => {
      const a = (deg * Math.PI) / 180;
      return [ox + (x + r * Math.cos(a)) * s, oy + (y + r * Math.sin(a)) * s * k - lift];
    });
  // back to front, so nearer hexagons overlap the ones behind
  const order = cells.map((p, i) => ({ p, i })).sort((a, b) => a.p[1] - b.p[1]);
  const front = order[order.length - 1].p;
  const bottom = Math.max(...cells.map(([, y]) => oy + y * s * k)) + (Math.sqrt(3) / 2) * R * s * k;
  return (
    <>
      <Pool cx={CX} cy={bottom + 80} rx={(wMM * s) / 2 + 40} id={glow} />
      <path
        className="mc-wire"
        d={order
          .slice(0, Math.min(4, n))
          .map(({ p }) => wire([ox + p[0] * s, oy + p[1] * s * k - t]))
          .join(" ")}
      />
      {order.map(({ p, i }) => (
        <g key={i}>
          <path className={solid ? "mc-lit-face" : "mc-lit"} d={poly(hexAt(p, R * 0.985))} />
          <path className="mc-body" d={solid ? poly(hexAt(p, R, t)) : `${poly(hexAt(p, R, t))} ${poly(hexAt(p, R - Math.max(45, 5 / s), t))}`} fillRule="evenodd" />
        </g>
      ))}
      <Dim a={[ox + (front[0] - R) * s, bottom + 30]} b={[ox + (front[0] + R) * s, bottom + 30]} label={mm(S)} />
    </>
  );
}
