"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Scrolling this far with the menu open closes it. */
const SCROLL_AWAY = 40;

/**
 * The menu on phones and tablets: a button in the bar and a panel that drops
 * under it, holding the desktop menu's links. The page is never locked: a link,
 * a tap outside, Escape or scrolling on closes it. The bar turns maroon with
 * the panel through :has() in globals.css.
 */
export function MobileMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const from = window.scrollY;
    const onScroll = () => Math.abs(window.scrollY - from) > SCROLL_AWAY && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    // tabbing out of the last link closes it too
    const onFocus = (e: FocusEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  return (
    <div ref={root} className="lg:hidden">
      <button
        ref={button}
        type="button"
        className="menu-btn"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden />
        <span aria-hidden />
      </button>
      <nav
        id="mobile-menu"
        aria-label="Main"
        className="menu-panel"
        data-open={open}
        data-lenis-prevent
        onClick={(e) => {
          const hit = (e.target as Element).closest<HTMLElement>("a, button");
          if (!hit) return;
          setOpen(false);
          // focus left in the bar would stop it sliding away on the scroll down
          hit.blur();
        }}
      >
        {children}
      </nav>
    </div>
  );
}
