import type Lenis from "lenis";

let instance: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  instance = l;
};

export const getLenis = () => instance;

/**
 * Hold the page still, behind the loader or a popup. Lenis hides the scrollbar while it is
 * stopped, which would widen the page and nudge everything sideways, so its
 * width is kept free as --sb (used in globals.css and by the 3D canvas).
 */
export function holdPage() {
  if (!instance) return; // reduced motion: the scrollbar stays
  if (!instance.isStopped) {
    const de = document.documentElement;
    de.style.setProperty("--sb", `${Math.max(0, window.innerWidth - de.clientWidth)}px`);
  }
  instance.stop();
}

/** Let the page go again, once the last popup has closed. */
export function releasePage() {
  if (document.querySelector("dialog[open]")) return;
  instance?.start();
  document.documentElement.style.removeProperty("--sb");
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Smooth scroll that works with or without Lenis (reduced motion). */
export function scrollToY(y: number, duration = 2.2, inOut: boolean | ((t: number) => number) = true) {
  if (instance) {
    const easing = typeof inOut === "function" ? inOut : inOut ? easeInOutCubic : easeOutCubic;
    instance.scrollTo(y, { duration, easing });
  } else {
    window.scrollTo({ top: y, behavior: "smooth" });
  }
}

/** cubic Hermite from 0 to 1 with start and end slopes m0, m1 (kept ≤ 3 so it never runs back) */
const hermite = (s: number, m0: number, m1: number) => {
  const a = Math.min(m0, 3);
  const b = Math.min(m1, 3);
  return (s * s * s - 2 * s * s + s) * a + (-2 * s * s * s + 3 * s * s) + (s * s * s - s * s) * b;
};

/**
 * A scroll in three legs, each with its own time: it gathers speed to `from`,
 * crosses `from`..`to` at an even pace (so something scrubbed there plays at
 * its own speed), then settles at the end. Positions and times in px and s;
 * returns the total duration and the easing for scrollToY.
 */
export function evenThrough(start: number, from: number, to: number, end: number, times: [number, number, number]) {
  const [t1, t2, t3] = times;
  const total = t1 + t2 + t3;
  const span = end - start || 1;
  const v = (to - from) / t2; // px a second through the even leg
  const a = from - start;
  const c = end - to;
  const easing = (t: number) => {
    const s = t * total;
    let y: number;
    if (s < t1) y = start + a * hermite(s / t1, 0, a > 0 ? (v * t1) / a : 0);
    else if (s < t1 + t2) y = from + v * (s - t1);
    else y = to + c * hermite((s - t1 - t2) / t3, c > 0 ? (v * t3) / c : 0, 0);
    return (y - start) / span;
  };
  return { duration: total, easing };
}
