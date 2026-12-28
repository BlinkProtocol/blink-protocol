// Landing roadmap section: the last shipped entry plus the next three planned, from lib/roadmap.data.ts.
import { FOOTNOTE } from "@/lib/roadmap.data";
import { PLANNED, SHIPPED_NEWEST, fullLabel, itemId } from "@/lib/roadmap";

export function RoadmapTeaser() {
  const rows = [...SHIPPED_NEWEST.slice(0, 1), ...PLANNED.slice(0, 3)];
  return (
    <section id="roadmap" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:px-20">
        <div>
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">Where the route <span className="italic text-copper">goes next</span></h2>
          <a href="/roadmap" className="mt-8 inline-flex items-center gap-2 border-b border-copper pb-1 text-sm text-cream-hi hover:text-copper">Full roadmap and changelog &rarr;</a>
        </div>
        <div>
          <ol className="border-t border-rule">
            {rows.map((it) => (
              <li key={itemId(it)} className="border-b border-rule">
                <a
                  href={`/roadmap${it.status === "shipped" ? "?tab=changelog" : ""}#${itemId(it)}`}
                  className="grid grid-cols-[92px_minmax(0,1fr)] gap-x-4 gap-y-1 py-4 sm:grid-cols-[110px_minmax(0,1fr)_auto] sm:items-baseline"
                >
                  <span className="font-mono text-[12px] text-sage">{fullLabel(it.date)}</span>
                  <span className="text-[16px] text-cream-hi hover:text-copper">{it.title}</span>
                  <span className="col-start-2 font-mono text-[11px] text-moss sm:col-start-3">
                    <span className={`mr-3 uppercase tracking-[0.14em] ${it.status === "shipped" ? "text-copper" : "text-moss"}`}>{it.status === "shipped" ? "Shipped" : "Planned"}</span>
                    {it.product}
                  </span>
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-5 font-mono text-[11px] text-moss">{FOOTNOTE}</p>
        </div>
      </div>
    </section>
  );
}
