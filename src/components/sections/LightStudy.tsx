import type { WAYS } from "@/content/homepage";

/** a beam from a fitting at `x`: `w` is half its width on the floor */
function Beam({ x, w, soft }: { x: number; w: number; soft: number }) {
  return (
    <>
      <path d={`M${x - 5} 34 H${x + 5} L${x + w} 186 H${x - w} Z`} fill="url(#ls-beam)" style={{ filter: `blur(${soft}px)` }} />
      <ellipse cx={x} cy="186" rx={w * 1.12} ry={5 + w * 0.07} fill="url(#ls-pool)" />
    </>
  );
}

/** a pendant globe, from warm to cool white: `level` is how far it is dimmed up */
function Globe({ x, id, level }: { x: number; id: string; level: number }) {
  return (
    <>
      <circle cx={x} cy="128" r="78" fill={`url(#ls-${id})`} opacity={level} />
      <circle cx={x} cy="128" r="21" fill={`url(#ls-${id}-core)`} />
    </>
  );
}

const WHITES = [
  { id: "warm", x: 60, level: 0.6, glow: "#ffa552", core: "#ffcf96", edge: "#e8954a" },
  { id: "mid", x: 150, level: 0.8, glow: "#ffd3a0", core: "#fff0da", edge: "#ffd09a" },
  { id: "cool", x: 240, level: 1, glow: "#cfe0ff", core: "#ffffff", edge: "#e9f0ff" },
];

/** a long curve of profile, hung on four wires */
const CURVE = "M-14 158 C44 74 92 88 132 134 S224 196 314 84";

/**
 * What each of the four points means, shown in light on a dark wall. The fitting
 * is always there; everything in `.lt` is light, and comes on as it scrolls in.
 */
export function LightStudy({ id }: { id: (typeof WAYS)[number]["id"] }) {
  return (
    <svg className="w-study" viewBox="0 0 300 300" preserveAspectRatio="xMidYMin slice" aria-hidden>
      {id === "colour" ? (
        // a painting under a gallery light: the user's pick of six (2026-12-30)
        <>
          <defs>
            <radialGradient id="ls-wall" gradientUnits="userSpaceOnUse" cx="150" cy="70" r="135">
              <stop offset="0" stopColor="#ffd9a8" stopOpacity="0.55" />
              <stop offset="0.55" stopColor="#ffb878" stopOpacity="0.16" />
              <stop offset="1" stopColor="#ffb068" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ls-lamp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe9cb" stopOpacity="0.72" />
              <stop offset="0.35" stopColor="#ffd3a0" stopOpacity="0.32" />
              <stop offset="1" stopColor="#ffc48a" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="ls-canvas" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
              <stop offset="0.4" stopColor="#000" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity="0.42" />
            </linearGradient>
            <clipPath id="ls-frame">
              <rect x="88" y="70" width="124" height="116" />
            </clipPath>
          </defs>
          <g className="lt">
            <rect width="300" height="300" fill="url(#ls-wall)" />
            <path d="M145 34 H155 L242 176 H58 Z" fill="url(#ls-lamp)" style={{ filter: "blur(5px)" }} />
          </g>
          <rect x="86" y="72" width="132" height="124" fill="#000" opacity="0.5" style={{ filter: "blur(6px)" }} />
          <g className="art">
            <rect x="84" y="66" width="132" height="124" fill="#c9a46a" />
            <g clipPath="url(#ls-frame)">
              <rect x="88" y="70" width="124" height="116" fill="#ead9bd" />
              <path d="M88 70 H150 C146 104 118 112 88 118 Z" fill="#1f5f6b" />
              <path d="M212 70 V140 C186 138 158 122 150 70 Z" fill="#d8942f" />
              <path d="M88 186 V132 C120 116 160 128 176 186 Z" fill="#8f1f33" />
              <path d="M212 186 H168 C164 156 184 142 212 134 Z" fill="#2c4a7c" />
              <circle cx="146" cy="122" r="21" fill="#d6492e" />
              <path d="M96 176 C120 150 150 146 206 158" fill="none" stroke="#ead9bd" strokeWidth="2.4" />
              <rect x="88" y="70" width="124" height="116" fill="url(#ls-canvas)" />
            </g>
          </g>
          <path className="line" d="M0 26 H300" />
          <rect className="body" x="144" y="26" width="12" height="8" />
        </>
      ) : null}
      {id === "beam" ? (
        // narrow, medium and wide, from one ceiling
        <>
          <defs>
            <linearGradient id="ls-beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe9cb" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#ffc98c" stopOpacity="0.5" />
              <stop offset="1" stopColor="#ffb068" stopOpacity="0.16" />
            </linearGradient>
            <radialGradient id="ls-pool">
              <stop offset="0" stopColor="#ffe3bd" stopOpacity="0.95" />
              <stop offset="0.6" stopColor="#ffbd7c" stopOpacity="0.45" />
              <stop offset="1" stopColor="#ffb068" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g className="lt">
            <Beam x={42} w={9} soft={0.8} />
            <Beam x={112} w={30} soft={1.6} />
            <Beam x={218} w={84} soft={3} />
          </g>
          <path className="line" d="M0 26 H300" />
          {[42, 112, 218].map((x) => (
            <rect key={x} className="body" x={x - 6} y="26" width="12" height="8" />
          ))}
        </>
      ) : null}
      {id === "control" ? (
        // the same globe three times: warm to cool, low to full
        <>
          <defs>
            {WHITES.flatMap((g) => [
              <radialGradient key={g.id} id={`ls-${g.id}`}>
                <stop offset="0" stopColor={g.glow} stopOpacity="0.75" />
                <stop offset="0.4" stopColor={g.glow} stopOpacity="0.24" />
                <stop offset="1" stopColor={g.glow} stopOpacity="0" />
              </radialGradient>,
              <radialGradient key={`${g.id}-core`} id={`ls-${g.id}-core`}>
                <stop offset="0.35" stopColor={g.core} />
                <stop offset="1" stopColor={g.edge} />
              </radialGradient>,
            ])}
          </defs>
          {WHITES.map((g) => (
            <g key={g.id}>
              <path className="line" d={`M${g.x} 0 V107`} />
              <circle className="body" cx={g.x} cy="128" r="21" />
            </g>
          ))}
          <g className="lt">
            {WHITES.map((g) => (
              <Globe key={g.id} x={g.x} id={g.id} level={g.level} />
            ))}
          </g>
        </>
      ) : null}
      {id === "custom" ? (
        // one profile, drawn to the room
        <>
          <path className="line" d="M42 0 V95 M118 0 V120 M196 0 V161 M268 0 V136" />
          <path d={CURVE} fill="none" stroke="#5a4c41" strokeWidth="6" />
          <g className="lt" fill="none">
            <path d={CURVE} stroke="#ffa552" strokeOpacity="0.34" strokeWidth="54" style={{ filter: "blur(22px)" }} />
            <path d={CURVE} stroke="#ffbe7d" strokeOpacity="0.75" strokeWidth="13" style={{ filter: "blur(6px)" }} />
            <path d={CURVE} stroke="#fff0da" strokeWidth="4.5" />
          </g>
        </>
      ) : null}
    </svg>
  );
}
