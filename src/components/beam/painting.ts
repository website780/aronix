/**
 * Chapter 03's artwork, painted in code: an abstract canvas of dry-brush
 * strokes on raw linen. Seeded, so it is the same painting on every visit.
 * (No stock image needed, and nothing to license.)
 */

type Pt = [number, number];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Catmull-Rom through the control points → evenly spaced samples with normals. */
function samplePath(ctrl: Pt[], step: number) {
  const out: { x: number; y: number; nx: number; ny: number }[] = [];
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  const raw: Pt[] = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let t = 0; t < 1; t += 0.02) {
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      raw.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  raw.push(ctrl[ctrl.length - 1]);
  // resample by arc length
  let acc = 0;
  let prev = raw[0];
  const pts: Pt[] = [prev];
  for (let i = 1; i < raw.length; i++) {
    const seg = Math.hypot(raw[i][0] - prev[0], raw[i][1] - prev[1]);
    acc += seg;
    if (acc >= step) {
      pts.push(raw[i]);
      acc = 0;
    }
    prev = raw[i];
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    out.push({ x: pts[i][0], y: pts[i][1], nx: -dy / l, ny: dx / l });
  }
  return out;
}

type StrokeOpts = {
  width: number;
  color: string;
  alpha?: number;
  /** 0 = loaded brush, 1 = very dry; dryness grows along the stroke */
  dry?: number;
  /** bristle spacing in px */
  density?: number;
};

/** One brush stroke drawn as individual bristles, with taper and dry-brush break-up. */
function brush(ctx: CanvasRenderingContext2D, r: () => number, ctrl: Pt[], o: StrokeOpts) {
  const path = samplePath(ctrl, 3);
  const n = path.length;
  if (n < 2) return;
  const count = Math.max(4, Math.round(o.width / (o.density ?? 1.6)));
  const dry = o.dry ?? 0.3;
  ctx.strokeStyle = o.color;
  ctx.lineCap = "round";
  for (let b = 0; b < count; b++) {
    const off = (b / (count - 1) - 0.5) * o.width + (r() - 0.5) * 1.5;
    const edge = Math.abs(off) / (o.width / 2);
    const load = 1 - r() * 0.35 - edge * edge * 0.4;
    ctx.globalAlpha = (o.alpha ?? 0.9) * (0.35 + r() * 0.65);
    ctx.lineWidth = 0.8 + r() * 1.8;
    const wobble = r() * 6.28;
    let drawing = false;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      // taper at both ends, more at the tail
      const taper = Math.min(1, t * 9) * Math.min(1, (1 - t) * 4 + 0.15);
      if (Math.abs(off) > (o.width / 2) * taper) {
        drawing = false;
        continue;
      }
      // dry brush: paint runs out along the stroke, bristle by bristle
      const paint = load - t * dry * (0.6 + r() * 0.8);
      if (paint < 0.12 + r() * 0.2) {
        drawing = false;
        continue;
      }
      const p = path[i];
      const w = Math.sin(t * 9 + wobble) * 0.6;
      const x = p.x + p.nx * (off + w);
      const y = p.y + p.ny * (off + w);
      if (!drawing) {
        ctx.moveTo(x, y);
        drawing = true;
      } else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** A ragged, almost-opaque block of colour: the underlayer of a field. */
function block(ctx: CanvasRenderingContext2D, r: () => number, box: [number, number, number, number], color: string, alpha: number) {
  const [x0, y0, x1, y1] = box;
  for (let pass = 0; pass < 3; pass++) {
    const inset = pass * 10;
    ctx.beginPath();
    const steps = 28;
    const edge = (t: number, a: [number, number], b: [number, number]) => {
      ctx.lineTo(a[0] + (b[0] - a[0]) * t + (r() - 0.5) * 22, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * 22);
    };
    const c: [number, number][] = [
      [x0 + inset, y0 + inset],
      [x1 - inset, y0 + inset],
      [x1 - inset, y1 - inset],
      [x0 + inset, y1 - inset],
    ];
    ctx.moveTo(c[0][0], c[0][1]);
    for (let e = 0; e < 4; e++) for (let i = 1; i <= steps; i++) edge(i / steps, c[e], c[(e + 1) % 4]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha * (pass === 0 ? 0.6 : 0.3);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A field of colour laid in with many broad, overlapping strokes. */
function field(
  ctx: CanvasRenderingContext2D,
  r: () => number,
  box: [number, number, number, number],
  colors: string[],
  opts: { strokes: number; width: number; alpha: number; tilt?: number },
) {
  const [x0, y0, x1, y1] = box;
  for (let i = 0; i < opts.strokes; i++) {
    const y = y0 + ((i + r() * 0.8) / opts.strokes) * (y1 - y0);
    const sx = x0 + (r() - 0.5) * 40;
    const ex = x1 + (r() - 0.5) * 50;
    const tilt = (opts.tilt ?? 0) + (r() - 0.5) * 16;
    const mid = (sx + ex) / 2;
    brush(
      ctx,
      r,
      [
        [sx, y],
        [mid, y + tilt * 0.5 + (r() - 0.5) * 10],
        [ex, y + tilt],
      ],
      {
        width: opts.width * (0.7 + r() * 0.6),
        color: colors[Math.floor(r() * colors.length)],
        alpha: opts.alpha,
        dry: 0.25 + r() * 0.4,
        density: 1.4,
      },
    );
  }
}

export function paintArtwork(width = 1200, height = 900): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const r = rng(20261209);
  const sx = width / 1200;
  const sy = height / 900;
  ctx.scale(sx, sy);

  // raw linen
  ctx.fillStyle = "#e4d9c6";
  ctx.fillRect(0, 0, 1200, 900);
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 900; i += 3) {
    ctx.fillStyle = i % 6 ? "#b9ab92" : "#f3ead9";
    ctx.fillRect(0, i, 1200, 1);
  }
  for (let i = 0; i < 1200; i += 3) {
    ctx.fillStyle = i % 6 ? "#b9ab92" : "#f3ead9";
    ctx.fillRect(i, 0, 1, 900);
  }
  ctx.globalAlpha = 1;

  // underpainting: a warm ochre field, a pale scumble, a rust block, an indigo band
  block(ctx, r, [80, 120, 710, 780], "#c48632", 1);
  block(ctx, r, [650, 90, 1120, 420], "#efe5d2", 0.9);
  block(ctx, r, [730, 480, 1105, 805], "#953b23", 1);
  block(ctx, r, [120, 650, 550, 760], "#2b3245", 0.9);
  field(ctx, r, [70, 110, 720, 790], ["#c98d36", "#d9a24a", "#b0702a", "#cf953f", "#e0b25e"], { strokes: 40, width: 84, alpha: 0.75, tilt: -14 });
  field(ctx, r, [640, 80, 1130, 430], ["#efe6d4", "#e6d6ba", "#f7f0e2"], { strokes: 22, width: 70, alpha: 0.7, tilt: 8 });
  field(ctx, r, [720, 470, 1115, 815], ["#a2432a", "#8e3520", "#b8552f", "#702818"], { strokes: 30, width: 66, alpha: 0.8, tilt: -6 });
  field(ctx, r, [110, 640, 560, 770], ["#2c3446", "#3a4560", "#21273a"], { strokes: 11, width: 46, alpha: 0.75, tilt: 10 });

  // the brushstroke: one sweeping dry-brush gesture in ink
  brush(
    ctx,
    r,
    [
      [150, 700],
      [300, 470],
      [470, 300],
      [700, 215],
      [930, 300],
      [1030, 520],
      [990, 640],
    ],
    { width: 96, color: "#141317", alpha: 1, dry: 0.55, density: 0.75 },
  );
  // a second, thinner return stroke
  brush(
    ctx,
    r,
    [
      [560, 600],
      [690, 520],
      [840, 545],
      [905, 640],
    ],
    { width: 34, color: "#18161c", alpha: 1, dry: 0.7, density: 0.7 },
  );
  // a line of vermilion
  brush(
    ctx,
    r,
    [
      [215, 175],
      [380, 150],
      [575, 162],
    ],
    { width: 10, color: "#d2391d", alpha: 1, dry: 0.35, density: 0.6 },
  );
  // gold flecks
  for (let i = 0; i < 26; i++) {
    const x = 760 + r() * 300;
    const y = 120 + r() * 260;
    brush(
      ctx,
      r,
      [
        [x, y],
        [x + 14 + r() * 20, y + (r() - 0.5) * 8],
      ],
      { width: 4 + r() * 5, color: "#c9a253", alpha: 0.8, dry: 0.4, density: 1 },
    );
  }

  // canvas tooth: fine grain over everything
  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const g = (r() - 0.5) * 14;
    d[i] += g;
    d[i + 1] += g;
    d[i + 2] += g;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
