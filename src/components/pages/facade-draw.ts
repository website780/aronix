import { FACADE } from "@/content/facade";

export type FacadeView = { beam: number; height: number; /** 0 to 1, the projectors' power */ on: number };

/** the light is worked out on a small grid and scaled up: it has no hard edges to lose */
const GRID = 260;
const LAMP = [255, 200, 138]; // 3000 K on warm stone
const NIGHT = [15, 17, 24];

let wall: HTMLCanvasElement | null = null;
let light: HTMLCanvasElement | null = null;
const layer = (c: HTMLCanvasElement | null, w: number, h: number) => {
  const el = c ?? document.createElement("canvas");
  if (el.width !== w) el.width = w;
  if (el.height !== h) el.height = h;
  return el;
};
/** the same small variation for the same stone, every time */
const grain = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * One frame: the stone (piers, courses, windows) multiplied by the light that
 * falls on it, then the lit rooms, the ground and the projectors.
 */
export function drawFacade(el: HTMLCanvasElement, v: FacadeView) {
  const g = el.getContext("2d");
  const W = el.width;
  const H = el.height;
  if (!g || !W || !H) return;
  const { bay, floor } = FACADE;

  // metres to pixels: the façade always fills the frame, with some sky and ground
  const ground = H * 0.9;
  const k = (ground - H * 0.09) / v.height;
  // wide frames leave the left for the words, so the middle pier sits right of centre
  const mid = W > H * 1.25 ? W * 0.68 : W * 0.5;
  const X = (m: number) => mid + m * k;
  const Y = (m: number) => ground - m * k;
  const top = Y(v.height);
  const first = Math.floor(-mid / k / bay) - 1;
  const last = Math.ceil((W - mid) / k / bay) + 1;

  // ---- the stone
  wall = layer(wall, W, H);
  const s = wall.getContext("2d")!;
  s.fillStyle = "#8d8478";
  s.fillRect(0, top, W, ground - top);
  const pier = 1.15;
  const course = 0.4;
  const rows = Math.ceil(v.height / course);
  for (let i = first; i <= last; i++) {
    const x = X(i * bay);
    for (let r = 0; r < rows; r++) {
      const y1 = Y(Math.min(v.height, (r + 1) * course));
      const h = Y(r * course) - y1;
      const t = grain(i, r);
      // the pier stands forward and is a little paler than the wall between
      s.fillStyle = `rgb(${196 + t * 26} ${184 + t * 25} ${166 + t * 24})`;
      s.fillRect(x - (pier / 2) * k, y1, pier * k, h);
      const u = grain(i + 40, r);
      s.fillStyle = `rgb(${132 + u * 20} ${123 + u * 19} ${110 + u * 18})`;
      s.fillRect(x + (pier / 2) * k, y1, (bay - pier) * k, h);
      if (k > 14) {
        s.fillStyle = "rgb(60 52 44 / 0.35)";
        s.fillRect(x - (pier / 2) * k, y1, bay * k, Math.max(1, k * 0.02));
      }
    }
    // the pier's far edge, in its own shade
    s.fillStyle = "rgb(40 34 28 / 0.55)";
    s.fillRect(x + (pier / 2 - 0.06) * k, top, 0.12 * k, ground - top);
  }
  // windows, a floor at a time
  const floors = Math.floor((v.height - 0.5) / floor);
  const rooms: [number, number, number, number, number][] = [];
  for (let f = 0; f < floors; f++)
    for (let i = first; i <= last; i++) {
      const x = X(i * bay + bay / 2 - 0.9);
      const y = Y(f * floor + 2.75);
      const w = 1.8 * k;
      const h = 1.95 * k;
      s.fillStyle = "#14161b";
      s.fillRect(x, y, w, h);
      s.fillStyle = "rgb(210 198 178)";
      s.fillRect(x - 0.08 * k, y + h, w + 0.16 * k, 0.12 * k);
      const lit = grain(i + 7, f + 3);
      if (lit > 0.8) rooms.push([x, y, w, h, lit]);
    }
  // the cornice
  s.fillStyle = "rgb(206 194 174)";
  s.fillRect(0, top, W, Math.max(2, 0.28 * k));

  // ---- the light on it
  const gw = GRID;
  const gh = Math.max(60, Math.round((GRID * H) / W));
  light = layer(light, gw, gh);
  const l = light.getContext("2d")!;
  const img = l.createImageData(gw, gh);
  const tan = Math.tan((v.beam / 2) * (Math.PI / 180));
  // the same lamp in every beam: spread it wide and it reaches less far
  const flux = 1.55 * v.on;
  for (let j = 0; j < gh; j++) {
    const m = (ground - ((j + 0.5) / gh) * H) / k;
    const r = 0.09 + Math.max(0, m) * tan; // half the beam's width at this height
    const sigma = r / 1.177; // half brightness at the beam's edge
    const reach = flux / Math.pow(r + 0.32, 0.98);
    const rise = Math.min(1, Math.max(0, m) / 0.9);
    const fade = 1 / (1 + Math.pow(Math.max(0, m) / 26, 2));
    for (let i = 0; i < gw; i++) {
      const x = (((i + 0.5) / gw) * W - mid) / k;
      let e = 0;
      if (m > 0 && v.on > 0) {
        const near = Math.round(x / bay);
        const span = Math.min(4, Math.ceil((sigma * 2.6) / bay));
        for (let p = near - span; p <= near + span; p++) {
          const d = (x - p * bay) / sigma;
          e += Math.exp(-0.5 * d * d);
        }
        e *= reach * rise * fade;
      }
      const t = 1 - Math.exp(-e);
      const o = (j * gw + i) * 4;
      img.data[o] = NIGHT[0] * 1.9 + t * LAMP[0];
      img.data[o + 1] = NIGHT[1] * 1.9 + t * LAMP[1];
      img.data[o + 2] = NIGHT[2] * 1.9 + t * LAMP[2];
      img.data[o + 3] = 255;
    }
  }
  l.putImageData(img, 0, 0);

  // ---- the frame
  const sky = g.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, "#0b0a09");
  sky.addColorStop(1, "#171a22");
  g.globalCompositeOperation = "source-over";
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  g.save();
  g.beginPath();
  g.rect(0, top, W, ground - top);
  g.clip();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(light, 0, 0, W, H);
  g.globalCompositeOperation = "multiply";
  g.drawImage(wall, 0, 0);
  g.globalCompositeOperation = "source-over";
  // a few rooms with someone home
  for (const [x, y, w, h, lit] of rooms) {
    g.fillStyle = `rgb(255 196 128 / ${0.16 + (lit - 0.8) * 1.1})`;
    g.fillRect(x, y, w, h);
    g.fillStyle = "rgb(20 16 12 / 0.6)";
    g.fillRect(x + w / 2 - Math.max(0.5, 0.03 * k), y, Math.max(1, 0.06 * k), h);
  }
  g.restore();

  // the paving, catching a little of it
  const pave = g.createLinearGradient(0, ground, 0, H);
  pave.addColorStop(0, "#1b1713");
  pave.addColorStop(1, "#0b0a09");
  g.fillStyle = pave;
  g.fillRect(0, ground, W, H - ground);
  for (let i = first; i <= last; i++) {
    const x = X(i * bay);
    const rad = Math.max(10, 1.1 * k);
    const pool = g.createRadialGradient(x, ground, 0, x, ground, rad);
    pool.addColorStop(0, `rgb(255 206 146 / ${0.5 * v.on})`);
    pool.addColorStop(1, "rgb(255 206 146 / 0)");
    g.fillStyle = pool;
    g.save();
    g.translate(0, ground);
    g.scale(1, 0.32);
    g.translate(0, -ground);
    g.fillRect(x - rad, ground, rad * 2, rad);
    g.restore();
    // the projector on its bracket
    const b = Math.max(3, 0.24 * k);
    g.fillStyle = "#050505";
    g.fillRect(x - b / 2, ground - b * 0.9, b, b);
    g.fillStyle = `rgb(255 232 200 / ${0.25 + 0.75 * v.on})`;
    g.fillRect(x - b / 2, ground - b, b, Math.max(1, b * 0.16));
  }
}
