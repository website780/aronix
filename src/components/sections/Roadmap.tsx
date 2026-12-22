const CHAPTERS = [
  { n: "07", title: "Seen in", body: "Real projects with hotspots on every fixture, linked to the products used.", from: "iGuzzini · Flos" },
  { n: "08", title: "Lights out", body: "Catalogues and datasheets, a project enquiry to a lighting specialist, and a footer that dims as you arrive.", from: "" },
];

export function Roadmap() {
  return (
    <section aria-labelledby="roadmap-title" className="relative z-10 border-t border-line bg-ink px-5 py-28 md:px-10 md:py-40">
      <div className="mx-auto grid max-w-[1400px] gap-14 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="eyebrow">Prototype · Chapters 01–06 of 08</p>
          <h2 id="roadmap-title" className="display mt-6 text-[clamp(2.2rem,4vw,3.6rem)]">
            The rest of the story.
          </h2>
          <p className="mt-6 max-w-sm text-[15px] font-light leading-relaxed text-white/60">
            Chapters 01–06 are built: the light engine, the product anatomy, the beam, the product finder, the magnetic track composer and the villa evening. The chapters below reuse the same engine and canvas.
          </p>
        </div>

        <ol className="md:col-span-8">
          {CHAPTERS.map((c) => (
            <li key={c.n} className="chapter-row group grid grid-cols-[3.5rem_1fr] gap-x-6 border-t border-line py-7 md:grid-cols-[5rem_1fr_10rem]">
              <span className="chapter-n text-[12px] tabular-nums tracking-[0.2em] text-white/40">{c.n}</span>
              <div>
                <h3 className="text-[clamp(1.25rem,2vw,1.7rem)] font-light tracking-[-0.01em] text-white">{c.title}</h3>
                <p className="mt-2 max-w-xl text-[14px] font-light leading-relaxed text-white/55">{c.body}</p>
              </div>
              {c.from ? (
                <span className="col-start-2 mt-3 text-[10px] uppercase tracking-[0.28em] text-white/35 md:col-start-auto md:mt-1 md:text-right">
                  After {c.from}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
