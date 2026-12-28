// opengraph-image for /roadmap; the card itself lives in components/roadmap/og-card.tsx.
import { CARD_ALT, CARD_SIZE, roadmapCard } from "@/components/roadmap/og-card";

export const alt = CARD_ALT;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function Image() {
  return roadmapCard();
}
