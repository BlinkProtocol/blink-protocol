// Blink on X. One source for the URL and the glyph so header and footer never drift.
export const X_URL = "https://x.com/blinkprotocoll";

export function XIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

/** Square header cell linking to Blink on X. */
export function XHeaderLink() {
  return (
    <a href={X_URL} target="_blank" rel="noreferrer" aria-label="Blink on X" title="Blink on X"
      className="flex items-center border-l border-rule px-5 text-cream-hi transition-colors hover:bg-forest-2 hover:text-copper">
      <XIcon />
    </a>
  );
}
