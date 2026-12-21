"use client";

import { useEffect, useRef, useState } from "react";
import { ROOM } from "@/legacy/home-2026-12-21/content/room";

type Side = "left" | "right" | "below";
type Spot = { x: number; y: number; show: boolean; side: Side; shift: number };
/** left, top, right, bottom in px */
type Box = [number, number, number, number];

/** above this (px from the top) a side label would run into the nav */
const NAV_CLEAR = 120;
/** room kept between two labels, and between a label and the screen edge */
const GAP = 12;
const EDGE = 16;

/** Same object-fit: cover maths as the shader (at zoom 1, no parallax). */
function imageToScreen(u: number, v: number, W: number, H: number): [number, number] {
  const va = W / H;
  const ta = ROOM.aspect;
  const sx = va > ta ? 1 : va / ta;
  const sy = va > ta ? ta / va : 1;
  const fx = ROOM.focus[0];
  const fy = 1 - ROOM.focus[1];
  const ox = Math.min(Math.max(fx - sx / 2, 0), 1 - sx);
  const oy = Math.min(Math.max(fy - sy / 2, 0), 1 - sy);
  const x = ((u - ox) / sx) * W;
  const y = H - ((1 - v - oy) / sy) * H;
  return [x, y];
}

/** Where a w×h label lands for a dot at (x, y). Offsets mirror .tag__text in globals.css. */
function labelBox(side: Side, x: number, y: number, w: number, h: number, shift = 0): Box {
  if (side === "right") return [x + 69, y - 24, x + 69 + w, y - 24 + h];
  if (side === "left") return [x - 69 - w, y - 24, x - 69, y - 24 + h];
  return [x - w / 2 + shift, y + 61, x + w / 2 + shift, y + 61 + h];
}

const overlaps = (a: Box, b: Box) =>
  a[0] < b[2] + GAP && b[0] < a[2] + GAP && a[1] < b[3] + GAP && b[1] < a[3] + GAP;

/**
 * Product callouts pinned to the fixtures in the photo. Always rendered (the
 * scroll timeline animates them). Each label takes its preferred side, else
 * hangs below its dot; a tag is hidden when its fitting is outside the crop
 * or neither label position fits on screen clear of the others.
 */
export function FixtureTags() {
  const [spots, setSpots] = useState<Record<string, Spot>>({});
  const tagEls = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const place = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const margin = Math.min(170, W * 0.2);

      // a dot may sit level with the nav (its label then hangs below), never above
      const fits = (x: number, y: number) => x > margin && x < W - margin && y > 44 && y < H * 0.62;
      const dots = ROOM.tags.map((t) => {
        const [x, y] = imageToScreen(t.at[0], t.at[1], W, H);
        if (fits(x, y)) return { x, y, inCrop: true, side: t.side as Side };
        // its fitting is cropped off: try the same product on a fitting nearer the middle
        const alt = "alt" in t ? t.alt : undefined;
        if (alt) {
          const [ax, ay] = imageToScreen(alt.at[0], alt.at[1], W, H);
          if (fits(ax, ay)) return { x: ax, y: ay, inCrop: true, side: alt.side as Side };
        }
        return { x, y, inCrop: false, side: t.side as Side };
      });

      // labels keep clear of every visible dot and of labels placed before them
      const taken: Box[] = dots.filter((d) => d.inCrop).map((d) => [d.x - 10, d.y - 10, d.x + 10, d.y + 10]);
      const next: Record<string, Spot> = {};

      ROOM.tags.forEach((t, i) => {
        const { x, y, inCrop, side: preferred } = dots[i];
        const el = tagEls.current[i];
        const text = el?.querySelector<HTMLElement>(".tag__text");
        let w = 0;
        let h = 0;
        if (el && text) {
          // measure the label: un-hide it for this synchronous read only, nothing paints in between
          const wasHidden = el.hidden;
          el.hidden = false;
          w = text.offsetWidth;
          h = text.offsetHeight;
          el.hidden = wasHidden;
        }

        const options: Side[] = y < NAV_CLEAR ? ["below"] : [preferred, "below"];
        // a label hanging below may slide sideways (up to half its width) to stay on screen
        const slide = (s: Side) =>
          s === "below" ? Math.min(Math.max(0, EDGE - (x - w / 2)), w / 2) - Math.min(Math.max(0, x + w / 2 - (W - EDGE)), w / 2) : 0;
        const side = inCrop
          ? options.find((s) => {
              const b = labelBox(s, x, y, w, h, slide(s));
              return b[0] >= EDGE && b[2] <= W - EDGE && !taken.some((o) => overlaps(o, b));
            })
          : undefined;
        const shift = side ? slide(side) : 0;
        if (side) taken.push(labelBox(side, x, y, w, h, shift));
        next[t.id] = { x, y, show: side !== undefined, side: side ?? preferred, shift };
      });
      setSpots(next);
    };

    let alive = true;
    place();
    // label widths change once the web font arrives
    document.fonts?.ready.then(() => alive && place());
    window.addEventListener("resize", place);
    return () => {
      alive = false;
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {ROOM.tags.map((t, i) => {
        const s = spots[t.id];
        return (
          <div
            key={t.id}
            ref={(el) => {
              tagEls.current[i] = el;
            }}
            className="tag pre"
            data-side={s?.side ?? t.side}
            hidden={!s?.show}
            style={{ left: s?.x ?? 0, top: s?.y ?? 0, ["--tag-shift" as string]: `${s?.shift ?? 0}px` }}
          >
            <span className="tag__dot" />
            <span className="tag__line" />
            <span className="tag__text">
              <span className="tag__name">{t.name}</span>
              <span className="tag__meta">{t.meta}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
