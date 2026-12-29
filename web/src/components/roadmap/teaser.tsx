// Landing roadmap section, read from lib/roadmap.data.ts by version: the shipped foundation, the version being
// built now with its in-progress milestones, and the version after it.
import { FOOTNOTE } from "@/lib/roadmap.data";
import { AFTER, CURRENT, LAST_SHIPPED_RELEASE, STATUS_LABEL, itemsOf, mixLabel, releaseStatus, vLabel } from "@/lib/roadmap";
import { Glyph } from "@/components/roadmap/status";

export function RoadmapTeaser() {
  const rows = [
    LAST_SHIPPED_RELEASE && { r: LAST_SHIPPED_RELEASE, tag: "Shipped" },
    CURRENT && { r: CURRENT, tag: "Now" },
    AFTER && { r: AFTER, tag: "Then" },
  ].filter((x): x is NonNullable<typeof x> => !!x);
  return (
    <section id="roadmap" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:px-20">
        <div>
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">Where the route <span className="italic text-copper">goes next</span></h2>
          <a href="/roadmap" className="mt-8 inline-flex items-center gap-2 border-b border-copper pb-1 text-sm text-cream-hi hover:text-copper">Full roadmap, V1 to V7, and changelog &rarr;</a>
        </div>
        <div>
          <ol className="border-t border-rule">
            {rows.map(({ r, tag }) => {
              const its = itemsOf(r.id);
              const active = r.id === CURRENT?.id ? its.filter((i) => i.status === "in_progress") : [];
              const st = releaseStatus(its);
              return (
                <li key={r.id} className="border-b border-rule py-4">
                  <a href={`/roadmap#${r.id}`} className="group grid grid-cols-[52px_minmax(0,1fr)] gap-x-4 gap-y-1 sm:grid-cols-[64px_minmax(0,1fr)_auto] sm:items-baseline">
                    <span className="font-mono text-[13px] text-copper">{vLabel(r.id)}</span>
                    <span className="text-[16px] text-cream-hi group-hover:text-copper">{r.title}</span>
                    <span className="col-start-2 font-mono text-[11px] text-moss sm:col-start-3">
                      <span className={`mr-3 uppercase tracking-[0.14em] ${tag === "Shipped" ? "text-copper" : "text-cream"}`}>{tag}</span>
                      {st === "shipped" ? `${its.length} shipped` : mixLabel(its)}
                    </span>
                  </a>
                  {active.length > 0 && (
                    <ul className="ml-[68px] mt-3 space-y-2 sm:ml-[80px]" aria-label={`${vLabel(r.id)} ${STATUS_LABEL.in_progress.toLowerCase()}`}>
                      {active.map((it) => (
                        <li key={it.id}>
                          <a href={`/roadmap#${it.id}`} className="inline-flex items-center gap-2.5 text-[14px] text-sage hover:text-copper">
                            <Glyph status={it.status} />
                            <span>{it.title}</span>
                            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-moss">{STATUS_LABEL[it.status]}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mt-5 font-mono text-[11px] leading-relaxed text-moss">{FOOTNOTE}</p>
        </div>
      </div>
    </section>
  );
}
