"use client";

import Image from "next/image";
import { useRef } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useReveal } from "@/lib/useReveal";
import { SPACES, spaceAnchor, type Space as SpaceType } from "@/content/spaces";
import { EnquireButton } from "@/components/enquiry/EnquireButton";
import { FamilyIcon } from "@/components/finder/FamilyIcon";
import { SiteLink } from "@/components/layout/SiteLink";

/** The five spaces one after the other, with their names on top as the way to jump to one. */
export function Spaces() {
  return (
    <div id="spaces" className="sp surface-paper">
      <nav aria-label="Spaces" className="sp-nav mx-auto max-w-[1400px] px-5 md:px-10">
        <ul>
          {SPACES.map((s) => (
            <li key={s.id}>
              <a href={`#${spaceAnchor(s.id)}`}>{s.name}</a>
            </li>
          ))}
        </ul>
      </nav>
      {SPACES.map((s) => (
        <Space key={s.id} space={s} />
      ))}
    </div>
  );
}

/**
 * One space: the client's photo beside a scene from the catalogue, their lights
 * coming up as they scroll in; then the client's words, three points from the
 * catalogue, and the lights for it, each opening its kind in the range.
 */
function Space({ space: s }: { space: SpaceType }) {
  const root = useRef<HTMLElement>(null);
  const words = useRef<HTMLDivElement>(null);
  // the words rise on their own, a photo later than the section; early enough that a
  // link to the space, which stops at the photos, finds them there
  useReveal(words, "top 88%");
  useGSAP(
    () => {
      const photos = root.current?.querySelector(".sp-photos");
      if (photos) ScrollTrigger.create({ trigger: photos, start: "top 72%", once: true, onEnter: () => photos.classList.add("is-lit") });
    },
    { scope: root },
  );
  return (
    <section ref={root} id={spaceAnchor(s.id)} aria-labelledby={`${spaceAnchor(s.id)}-title`} className="sp-one mx-auto max-w-[1400px] px-5 md:px-10">
      <div className="sp-photos">
        <div className="sp-photo">
          <Image src={s.wide ?? s.photo} alt="" fill quality={90} sizes="(min-width: 1400px) 900px, (min-width: 768px) 68vw, 100vw" style={{ objectPosition: s.at }} />
        </div>
        <div className="sp-photo sp-photo--second">
          <Image src={s.second.src} alt="" fill quality={90} sizes="(min-width: 1400px) 400px, 32vw" style={{ objectPosition: s.second.at }} />
        </div>
      </div>
      <div ref={words} className="sp-words">
        <div className="sp-text">
          <h2 id={`${spaceAnchor(s.id)}-title`} className="f-title">
            <span className="ln"><span>{s.name}</span></span>
          </h2>
          <p className="sp-quote pre" data-reveal>
            {s.quote} <em>{s.em}</em>
          </p>
          <p className="sp-body pre" data-reveal>
            {s.body}
          </p>
          <div className="pre" data-reveal>
            <EnquireButton className="link-arrow" prefill={{ topic: `${s.name} project`, type: s.type }}>
              {s.link}
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </EnquireButton>
          </div>
        </div>
        <dl className="sp-points pre" data-reveal>
          {s.points.map((p) => (
            <div key={p.title}>
              <dt>{p.title}</dt>
              <dd>{p.body}</dd>
            </div>
          ))}
        </dl>
        <div className="sp-lights pre" data-reveal>
          <h3>{s.look}</h3>
          <ul>
            {s.families.map((f) => (
              <li key={f.id}>
                <SiteLink href={f.href} className="sp-light">
                  <FamilyIcon id={f.id} />
                  {f.name}
                </SiteLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
