"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef } from "react";
import { gsap } from "@/legacy/home-2026-12-21/lib/gsap";
import { getLenis } from "@/legacy/home-2026-12-21/lib/scroll";
import { openEnquiry } from "@/legacy/home-2026-12-21/lib/enquire";
import {
  APPLICATIONS,
  MOUNTINGS,
  productDatasheet,
  productImage,
  type Product,
} from "@/legacy/home-2026-12-21/content/catalogue";

type Props = {
  product: Product | null;
  /** position in the filtered list, for the counter and prev / next */
  index: number;
  total: number;
  onStep: (dir: -1 | 1) => void;
  onClosed: () => void;
};

const appLabel = (id: string) => APPLICATIONS.find((a) => a.id === id)?.label ?? id;
const mountLabel = (id: string) => MOUNTINGS.find((m) => m.id === id)?.label ?? id;

/**
 * The spec sheet: a modal panel from the right. Esc, the close button or a
 * click on the backdrop close it; the page stays still behind it.
 */
export function SpecSheet({ product, index, total, onStep, onClosed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  useEffect(() => {
    const d = dialog.current;
    if (!d || !product) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!d.open) {
      d.showModal();
      getLenis()?.stop();
      if (!still) gsap.fromTo(panel.current, { xPercent: 100 }, { xPercent: 0, duration: 0.8, ease: "expo.out" });
    } else {
      // stepping to the next product: the panel stays, the contents change
      if (panel.current) panel.current.scrollTop = 0;
      if (!still) gsap.fromTo(body.current, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: "expo.out" });
    }
  }, [product]);

  const close = useCallback(() => {
    const d = dialog.current;
    if (!d?.open || closing.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.close();
      return;
    }
    closing.current = true;
    gsap.to(panel.current, {
      xPercent: 100,
      duration: 0.45,
      ease: "power3.in",
      onComplete: () => {
        closing.current = false;
        d.close();
      },
    });
  }, []);

  const p = product;

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={() => {
        getLenis()?.start();
        onClosed();
      }}
      // the panel fills the dialog, so only a click on the backdrop lands here
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div ref={panel} className="sheet__panel" data-lenis-prevent>
        {p ? (
          <>
            <div className="sheet__bar">
              <span className="readout text-fg/70">
                {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
              </span>
              <div className="flex items-center gap-2">
                <button type="button" className="sheet__btn" onClick={() => onStep(-1)} aria-label="Previous luminaire" disabled={total < 2}>
                  <svg viewBox="0 0 16 16" aria-hidden><path d="M10 3L5 8l5 5" /></svg>
                </button>
                <button type="button" className="sheet__btn" onClick={() => onStep(1)} aria-label="Next luminaire" disabled={total < 2}>
                  <svg viewBox="0 0 16 16" aria-hidden><path d="M6 3l5 5-5 5" /></svg>
                </button>
                <button type="button" className="sheet__btn sheet__btn--close" onClick={close} aria-label="Close spec sheet">
                  <svg viewBox="0 0 16 16" aria-hidden><path d="M4 4l8 8M12 4l-8 8" /></svg>
                </button>
              </div>
            </div>

            <div ref={body} className="sheet__body">
              {/* the photo beside the name, so the whole sheet fits one screen */}
              <div className="sheet__head">
              <div className="sheet__stage">
                <span className="sheet__glow" aria-hidden />
                <Image
                  key={p.id}
                  src={productImage(p.id)}
                  width={p.img.w}
                  height={p.img.h}
                  alt={p.name}
                  unoptimized
                  className="sheet__img"
                  style={{ maxWidth: `${(p.fit?.[0] ?? 0.62) * 100}%`, maxHeight: `${(p.fit?.[1] ?? 0.7) * 100}%` }}
                />
                {p.isNew ? <span className="f-new">New</span> : null}
              </div>

              <div className="sheet__id">
              <p className="eyebrow !text-[10px]">
                {mountLabel(p.mounting)} · {p.family}
              </p>
              <h2 id="sheet-title" className="sheet__title display mt-2 text-[clamp(1.7rem,2.6vw,2.2rem)]">
                {p.name}
              </h2>
              <p className="sheet__for mt-2 text-[13px]">
                For {p.applications.map(appLabel).join(" · ").toLowerCase()}
              </p>
              </div>
              </div>

              <dl className="sheet__specs">
                {p.specs.map(([k, v]) => (
                  <div key={k} className={`sheet__row${v.length > 34 ? " sheet__row--wide" : ""}`}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="sheet__actions">
                <a className="btn-lamp" href={productDatasheet(p.id)} target="_blank" rel="noopener">
                  <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4">
                    <path d="M8 2.5v8M4.5 7.5L8 11l3.5-3.5M3 13.5h10" />
                  </svg>
                  Datasheet
                  <span className="btn-lamp__meta">
                    PDF · {p.datasheet.kb} KB
                  </span>
                </a>
                <button
                  type="button"
                  className="btn-ghost"
                  data-enquire
                  onClick={() => openEnquiry({ topic: `${p.name}, ${p.family}` })}
                >
                  Enquire<span className="sheet__more">&nbsp;for a project</span>
                </button>
              </div>

              <p className="sheet__note mt-4 text-[11px] leading-relaxed">
                Aronix {p.source.catalogue} catalogue 2026, p. {p.source.pages}. Confirm with the datasheet before ordering.
              </p>
            </div>
          </>
        ) : null}
      </div>
    </dialog>
  );
}
