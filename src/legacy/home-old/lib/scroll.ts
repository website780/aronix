import type Lenis from "lenis";

let instance: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  instance = l;
};

export const getLenis = () => instance;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Smooth scroll that works with or without Lenis (reduced motion). */
export function scrollToY(y: number, duration = 2.2, inOut = true) {
  if (instance) {
    instance.scrollTo(y, { duration, easing: inOut ? easeInOutCubic : easeOutCubic });
  } else {
    window.scrollTo({ top: y, behavior: "smooth" });
  }
}
