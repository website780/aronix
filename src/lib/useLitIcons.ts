import type { RefObject } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";

/** The light in each line drawing (`.w-ico`, `.w-study`) of a section comes on as it scrolls in. */
export function useLitIcons(root: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const icons = root.current?.querySelectorAll<SVGElement>(".w-ico, .w-study");
      if (!icons) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        icons.forEach((i) => i.classList.add("is-on"));
        return;
      }
      icons.forEach((icon) =>
        ScrollTrigger.create({
          trigger: icon,
          start: "top 82%",
          once: true,
          onEnter: () => window.setTimeout(() => icon.classList.add("is-on"), 350),
        }),
      );
    },
    { scope: root },
  );
}
