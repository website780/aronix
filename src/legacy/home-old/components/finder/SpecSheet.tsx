"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef } from "react";
import { gsap } from "@/legacy/home-old/lib/gsap";
import { getLenis } from "@/legacy/home-old/lib/scroll";
import { openEnquiry } from "@/legacy/home-old/lib/enquire";
import { APPLICATIONS, MOUNTINGS, productImage, type Product } from "@/legacy/home-old/content/catalogue";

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
/** the client keeps installation detail (cut-outs) for the datasheet, which is on request */
const shownSpec = ([k]: readonly [string, string]) => !/^cut-?out/i.test(k);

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
              <p className="eyebrow">
                {mountLabel(p.mounting)} · {p.family}
              </p>
              <h2 id="sheet-title" className="sheet__title display mt-2 text-[length:var(--t-title)]">
                {p.name}
              </h2>
              <p className="sheet__for mt-2 text-[length:var(--t-note)]">
                For {p.applications.map(appLabel).join(" · ").toLowerCase()}
              </p>
              </div>
              </div>

              <dl className="sheet__specs">
                {p.specs.filter(shownSpec).map(([k, v]) => (
                  <div key={k} className={`sheet__row${v.length > 34 ? " sheet__row--wide" : ""}`}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="sheet__actions">
                <button
                  type="button"
                  className="btn-lamp"
                  data-enquire
                  onClick={() =>
                    openEnquiry({
                      topic: `${p.name}, ${p.family}`,
                      message: `We'd like to know more about the ${p.name} (${p.family}), with its datasheet, for a project.`,
                    })
                  }
                >
                  Enquire now
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  data-enquire
                  onClick={() =>
                    openEnquiry({
                      topic: `${p.source.catalogue} catalogue`,
                      catalogues: [p.source.catalogue === "Outdoor" ? "outdoor" : "indoor"],
                    })
                  }
                >
                  Request<span className="sheet__more">&nbsp;the {p.source.catalogue.toLowerCase()}</span>&nbsp;catalogue
                </button>
              </div>

              <p className="sheet__note mt-4 text-[length:var(--t-ui)] leading-relaxed">
                Aronix {p.source.catalogue} catalogue 2026, p. {p.source.pages}. Datasheets on request.
              </p>
            </div>
          </>
        ) : null}
      </div>
    </dialog>
  );
}
