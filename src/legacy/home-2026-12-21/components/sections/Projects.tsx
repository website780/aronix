"use client";

import Image from "next/image";
import { useRef } from "react";
import { useReveal } from "@/legacy/home-2026-12-21/lib/useReveal";
import { PROJECTS } from "@/legacy/home-2026-12-21/content/homepage";

/**
 * Selected projects. Renders nothing until `PROJECTS` in
 * src/content/homepage.ts has real entries from the client.
 */
export function Projects() {
  if (!PROJECTS.length) return null;
  return <ProjectGrid />;
}

function ProjectGrid() {
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  return (
    <section ref={root} id="projects" aria-labelledby="projects-title" className="projects">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="pj-head">
          <h2 id="projects-title" className="pj-title">
            <span className="ln"><span>Selected projects.</span></span>
          </h2>
          <a href="#" className="link-arrow pre" data-reveal>
            All projects
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </a>
        </div>
        <ul className="pj-grid">
          {PROJECTS.map((p) => (
            <li key={p.id} className="pj-card pre" data-batch>
              <a href="#" className="pj-link">
                <span className="pj-photo">
                  <Image src={p.photo} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
                </span>
                <span className="pj-name">{p.name}</span>
                <span className="pj-meta">
                  {p.city} · {p.type} · {p.year}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
