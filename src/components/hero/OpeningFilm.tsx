"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useLight } from "@/lib/light-store";

/**
 * The film's files in public/video: opening.mp4 with its first frame
 * opening.webp (16:9), and opening-tall.mp4 with opening-tall.webp (9:16) for
 * phones and tablets held upright. The client's own film (2027-01-02), 42
 * seconds, looping, compressed from 22 MB and without its sound or its two
 * stray frames at the start and end; the Aronix mark in its lower right corner
 * was painted out at the user's word. The upright cut shows the middle of the
 * picture, framed above the film's captions, which would be cut off there. To
 * change the film, replace the four files under the same names.
 */
const FILM = "/video/opening";
/** keep in step with the <source> below */
const TALL = "(max-width: 1023px) and (orientation: portrait)";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The top of the page: one silent, looping film that fills the screen, with a
 * line and a link over it; the hero follows as you scroll. The still under it
 * is the film's first frame, so nothing jumps when it starts, and it stays if
 * the browser won't play (low power mode) or the visitor asked for less
 * motion; the button plays or pauses it. The film rests while it is off screen.
 */
export function OpeningFilm() {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  /** the visitor's wish: on, unless they paused it or prefer less motion */
  const wanted = useRef(true);
  const seen = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);

  const sync = () => {
    const v = video.current;
    if (!v) return;
    if (!wanted.current || !seen.current || !useLight.getState().introDone) {
      v.pause();
      return;
    }
    if (!v.src) v.src = `${FILM}${window.matchMedia(TALL).matches ? "-tall" : ""}.mp4`;
    v.muted = true; // browsers only start a silent film by themselves
    v.play().catch(() => {});
  };

  // ---- the film: loads behind the loader, starts as it lifts ---------------
  useEffect(() => {
    const v = video.current;
    const section = root.current;
    if (!v || !section) return;
    if (still()) wanted.current = false;
    else v.src = `${FILM}${window.matchMedia(TALL).matches ? "-tall" : ""}.mp4`;

    const watch = new IntersectionObserver(([e]) => {
      seen.current = e.isIntersecting;
      sync();
    });
    watch.observe(section);
    return () => watch.disconnect();
  }, []);

  // ---- intro after the loader: the header, the line, the film --------------
  useEffect(() => {
    const play = () => {
      sync();
      const q = gsap.utils.selector(root);
      const quick = still();
      const t = (s: number) => (quick ? 0 : s);
      gsap.fromTo(q(".ln > span"), { yPercent: 110, y: 0 }, { yPercent: 0, duration: t(1.4), stagger: t(0.1), ease: "expo.out", delay: t(0.15) });
      gsap.fromTo(q(".film__foot"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: t(1.2), ease: "expo.out", delay: t(0.55) });
    };
    const header = () => gsap.fromTo(".site-header", { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: still() ? 0 : 1.2, ease: "expo.out", delay: still() ? 0 : 0.4 });
    // back from another page: the header is there already
    if (useLight.getState().introDone) {
      gsap.set(".site-header", { autoAlpha: 1, y: 0 });
      play();
      return;
    }
    return useLight.subscribe((s, prev) => {
      if (!s.introDone || prev.introDone) return;
      play();
      header();
    });
  }, []);

  return (
    <section ref={root} id="top" aria-labelledby="film-title" className="film">
      <div className="film__media" aria-hidden>
        <picture>
          <source media={TALL} srcSet={`${FILM}-tall.webp`} />
          <img src={`${FILM}.webp`} alt="" fetchPriority="high" />
        </picture>
        <video
          ref={video}
          className={started ? "is-on" : undefined}
          muted
          loop
          playsInline
          preload="auto"
          tabIndex={-1}
          onPlaying={() => {
            setStarted(true);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
        />
      </div>
      <div className="film__shade" aria-hidden />

      <h1 id="film-title" className="film__title">
        <span className="ln"><span>Architectural LED lighting,</span></span>{" "}
        <span className="ln"><span>designed and made in Mumbai.</span></span>
      </h1>

      <div className="film__foot pre">
        <a href="#range" className="link-arrow">
          Explore the range
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </a>
        <button
          type="button"
          className="film__btn"
          aria-label={playing ? "Pause the film" : "Play the film"}
          onClick={() => {
            wanted.current = !playing;
            sync();
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden>
            {playing ? <path d="M5.5 3.5v9M10.5 3.5v9" /> : <path d="M5 3.2v9.6L12.6 8z" />}
          </svg>
        </button>
      </div>
    </section>
  );
}
