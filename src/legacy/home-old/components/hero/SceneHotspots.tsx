"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SCENE_ASPECT, cropFocus, sceneById, type Hotspot } from "@/legacy/home-old/content/room";
import { useLight } from "@/legacy/home-old/lib/light-store";

type Side = Hotspot["side"];
type Spot = { x: number; y: number; show: boolean; side: Side; shift: number };
/** left, top, right, bottom in px */
type Box = [number, number, number, number];

/** above this (px from the top) a side label would run into the nav */
const NAV_CLEAR = 120;
/** room kept between two labels, and between a label and the screen edge */
const GAP = 12;
const EDGE = 16;

/** Same object-fit: cover maths as the shader (at zoom 1, no parallax). */
function imageToScreen(u: number, v: number, sceneFocus: readonly [number, number], W: number, H: number): [number, number] {
  const focus = cropFocus(sceneFocus, W, H);
  const va = W / H;
  const ta = SCENE_ASPECT;
  const sx = va > ta ? 1 : va / ta;
  const sy = va > ta ? ta / va : 1;
  const ox = Math.min(Math.max(focus[0] - sx / 2, 0), 1 - sx);
  const oy = Math.min(Math.max(focus[1] - sy / 2, 0), 1 - sy);
  return [((u - ox) / sx) * W, ((v - oy) / sy) * H];
}

/** Where a w×h label lands for a dot at (x, y). Offsets mirror .tag__text in globals.css. */
function labelBox(side: Side, x: number, y: number, w: number, h: number, shift = 0): Box {
  if (side === "right") return [x + 69, y - 24, x + 69 + w, y - 24 + h];
  if (side === "left") return [x - 69 - w, y - 24, x - 69, y - 24 + h];
  return [x - w / 2 + shift, y + 61, x + w / 2 + shift, y + 61 + h];
}

const overlaps = (a: Box, b: Box, gap = GAP) =>
  a[0] < b[2] + gap && b[0] < a[2] + gap && a[1] < b[3] + gap && b[1] < a[3] + gap;

/**
 * The fittings in the scene on screen, each a point of light on the photo.
 * A label opens on hover (desktop) or tap (touch), one at a time. A point hides when its fitting is
 * cropped off or sits under the Smart Control panel; a label takes its
 * preferred side, else hangs below its point, clear of the other labels.
 */
export function SceneHotspots() {
  const sceneId = useLight((s) => s.scene);
  const scene = sceneById(sceneId);
  const [spots, setSpots] = useState<Record<string, Spot>>({});
  const [open, setOpen] = useState<string | null>(null);
  // a new scene closes any open label (reset while rendering, not in an effect)
  const [openIn, setOpenIn] = useState(sceneId);
  if (openIn !== sceneId) {
    setOpenIn(sceneId);
    setOpen(null);
  }
  const tagEls = useRef<(HTMLDivElement | null)[]>([]);
  /** how the last press came: a mouse has already opened the label by hovering */
  const pointer = useRef("");

  const place = useCallback(() => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    // a point may sit near the edge: its label opens towards the middle
    const margin = 36;
    // the panel's layout box (it slides in with a transform, which offsets ignore)
    const dock = document.querySelector<HTMLElement>(".h-dock");
    const dockBox: Box | null =
      dock && dock.offsetWidth > 0
        ? [dock.offsetLeft, dock.offsetTop, dock.offsetLeft + dock.offsetWidth, dock.offsetTop + dock.offsetHeight]
        : null;
    const underDock = (x: number, y: number) => dockBox !== null && overlaps([x - 12, y - 12, x + 12, y + 12], dockBox, 8);

    // a point may sit level with the nav (its label then hangs below), never above
    const fits = (x: number, y: number) => x > margin && x < W - margin && y > 44 && y < H - 40 && !underDock(x, y);
    const dots = scene.hotspots.map((t) => {
      const [x, y] = imageToScreen(t.at[0], t.at[1], scene.focus, W, H);
      if (fits(x, y)) return { x, y, inCrop: true, side: t.side };
      if (t.alt) {
        const [ax, ay] = imageToScreen(t.alt.at[0], t.alt.at[1], scene.focus, W, H);
        if (fits(ax, ay)) return { x: ax, y: ay, inCrop: true, side: t.alt.side };
      }
      return { x, y, inCrop: false, side: t.side };
    });

    // a label keeps clear of every visible point and of the panel
    const taken: Box[] = dots.filter((d) => d.inCrop).map((d) => [d.x - 10, d.y - 10, d.x + 10, d.y + 10]);
    if (dockBox) taken.push(dockBox);
    const next: Record<string, Spot> = {};

    scene.hotspots.forEach((t, i) => {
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

      const options: Side[] = y < NAV_CLEAR ? ["below"] : [preferred, preferred === "left" ? "right" : "left", "below"];
      // a label hanging below may slide sideways (up to half its width) to stay on screen
      const slide = (s: Side) =>
        s === "below" ? Math.min(Math.max(0, EDGE - (x - w / 2)), w / 2) - Math.min(Math.max(0, x + w / 2 - (W - EDGE)), w / 2) : 0;
      const ok = (s: Side, strict: boolean) => {
        const b = labelBox(s, x, y, w, h, slide(s));
        return b[0] >= EDGE && b[2] <= W - EDGE && b[3] <= H - EDGE && (!strict || !taken.some((o) => overlaps(o, b)));
      };
      // one label shows at a time: if it can't stay clear, it need only fit on screen
      const side = inCrop ? (options.find((s) => ok(s, true)) ?? options.find((s) => ok(s, false))) : undefined;
      const shift = side ? slide(side) : 0;
      next[t.id] = { x, y, show: inCrop, side: side ?? "below", shift };
    });
    setSpots(next);
  }, [scene]);

  useEffect(() => {
    let alive = true;
    place();
    // label widths change once the web font arrives
    document.fonts?.ready.then(() => alive && place());
    window.addEventListener("resize", place);
    return () => {
      alive = false;
      window.removeEventListener("resize", place);
    };
  }, [place]);

  // a tap anywhere else closes an open label
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.(".hs")) setOpen(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div className="hs-layer pre pointer-events-none absolute inset-0">
      <div key={scene.id} className="hs-set absolute inset-0">
        {scene.hotspots.map((t, i) => {
          const s = spots[t.id];
          const isOpen = open === t.id;
          return (
            <div
              key={t.id}
              ref={(el) => {
                tagEls.current[i] = el;
              }}
              className="tag hs"
              data-side={s?.side ?? t.side}
              data-open={isOpen}
              hidden={!s?.show}
              style={{ left: s?.x ?? 0, top: s?.y ?? 0, ["--tag-shift" as string]: `${s?.shift ?? 0}px`, ["--i" as string]: i }}
            >
              <button
                type="button"
                className="hs__hit"
                aria-label={`${t.name}: ${t.meta}`}
                aria-expanded={isOpen}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(t.id)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setOpen((o) => (o === t.id ? null : o))}
                onPointerDown={(e) => {
                  pointer.current = e.pointerType;
                }}
                onClick={() => {
                  if (pointer.current === "mouse") setOpen(t.id);
                  else setOpen((o) => (o === t.id ? null : t.id));
                  pointer.current = "";
                }}
              >
                <span className="tag__dot" />
              </button>
              <span className="tag__line" aria-hidden />
              <span className="tag__text" aria-hidden>
                <span className="tag__name">{t.name}</span>
                <span className="tag__meta">{t.meta}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
