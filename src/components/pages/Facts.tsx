"use client";

import { useRef } from "react";
import { useReveal } from "@/lib/useReveal";
import { useLitIcons } from "@/lib/useLitIcons";
import type { SitePage } from "@/content/pages";
import { FactIcon } from "./FactIcon";

/** Four short facts a specifier settles first, each under a line drawing whose light comes on as it scrolls in. */
export function Facts({ page }: { page: SitePage }) {
  const root = useRef<HTMLElement>(null);
  useReveal(root);
  useLitIcons(root);
  return (
    <section ref={root} aria-labelledby={`${page.id}-facts`} className="fa surface-paper">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 id={`${page.id}-facts`} className="f-title">
          <span className="ln"><span>{page.facts.title}</span></span>
        </h2>
        <ul className="fa-list">
          {page.facts.items.map((f) => (
            <li key={f.title} className="pre" data-batch>
              <FactIcon id={f.icon} />
              <div>
                <h3 className="fa-title">{f.title}</h3>
                <p className="fa-body">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
