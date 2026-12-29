// Status marks for the roadmap: shape AND text carry the meaning, never colour alone. Plain module (no hooks),
// shared by the client roadmap view and the server-rendered landing teaser.
import type { Status } from "@/lib/roadmap.data";
import { STATUS_LABEL } from "@/lib/roadmap";

/** Status mark: shape AND text carry the meaning, never colour alone. */
export function Glyph({ status, className = "" }: { status: Status; className?: string }) {
  const base = `inline-block h-[9px] w-[9px] shrink-0 ${className}`;
  if (status === "shipped") return <span className={`${base} bg-copper`} aria-hidden />;
  if (status === "in_progress") return <span className={`${base} border border-copper`} style={{ background: "linear-gradient(90deg, var(--copper) 50%, transparent 50%)" }} aria-hidden />;
  if (status === "exploring") return <span className={`${base} rotate-45 scale-[0.8] border border-dashed border-sage`} aria-hidden />;
  if (status === "blocked") return <span className={`${base} border border-rust bg-[linear-gradient(45deg,transparent_42%,var(--rust)_42%,var(--rust)_58%,transparent_58%)]`} aria-hidden />;
  return <span className={`${base} border border-sage`} aria-hidden />;
}
const STATUS_TEXT: Record<Status, string> = { shipped: "text-copper", in_progress: "text-cream-hi", planned: "text-sage", exploring: "text-moss", blocked: "text-rust" };
export function StatusLabel({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.14em] ${STATUS_TEXT[status]}`}>
      <Glyph status={status} />
      {STATUS_LABEL[status]}
    </span>
  );
}
