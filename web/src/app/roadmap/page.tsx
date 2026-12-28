import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { Legend, Roadmap } from "@/components/roadmap/route";
import { FOOTNOTE, REPO_URL, REVIEW_URL } from "@/components/roadmap/links";
import { ROADMAP_COUNTS } from "@/components/roadmap/counts";

export const metadata: Metadata = {
  title: "Roadmap · Blink Protocol",
  description: "Where the Blink route goes: launch, more routes, credit and hardening. Plans, not promises.",
};

export default function RoadmapPage() {
  return (
    <>
      <SiteNav current="/roadmap" />
      <main className="overflow-x-clip">
        <section className="border-b border-rule">
          <div className="mx-auto max-w-[1440px] px-6 pb-14 pt-20 lg:px-20 lg:pb-16 lg:pt-28">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-copper">Roadmap</p>
            <h1 className="mt-4 max-w-4xl font-serif text-[44px] font-medium leading-[1.02] tracking-[-0.02em] text-cream-hi sm:text-[72px]">
              The route, <span className="italic text-copper">station by station</span>
            </h1>
            <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
              <p className="max-w-xl text-lg leading-relaxed text-sage">
                Four stations on one line. The first is on-chain and you can check it on the proof page. The capsule stops where Blink is today; the dashed track is the plan.
              </p>
              <Legend />
            </div>
          </div>
        </section>

        <section className="border-b border-rule">
          <div className="mx-auto max-w-[1440px] px-6 pb-20 pt-16 lg:px-20 lg:pb-24 lg:pt-20">
            <Roadmap counts={ROADMAP_COUNTS} />
            <p className="mt-14 border-t border-rule pt-5 font-mono text-[11px] text-moss">{FOOTNOTE}</p>
          </div>
        </section>

        <section className="border-b border-rule">
          <div className="mx-auto grid max-w-[1440px] gap-6 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:px-20">
            <h2 className="font-serif text-3xl text-cream-hi sm:text-4xl">Check the finished track <span className="italic text-copper">yourself</span></h2>
            <ul className="border-t border-rule text-cream">
              {([["Deployment proof", "Every contract, its deploy transaction and live checks", "/proof"], ["Source code", "Contracts and web, MIT licensed", REPO_URL], ["Security review", "Slither plus manual review, Dec 2026", REVIEW_URL]] as const).map(([l, d, h]) => (
                <li key={l} className="border-b border-rule">
                  <a href={h} {...(h.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 hover:text-copper">
                    <span className="text-lg text-cream-hi">{l}</span>
                    <span className="text-sm text-sage">{d} &rarr;</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
