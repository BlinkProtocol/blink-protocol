// Shared link card for /roadmap (opengraph-image + twitter-image): Blink mark | hairline | "Roadmap",
// centred on a forest gradient, in the style of heyrobin.si/roadmap. Rendered at build time by next/og.
import { ImageResponse } from "next/og";

export const CARD_ALT = "Blink Protocol roadmap";
export const CARD_SIZE = { width: 1200, height: 630 };

// The Blink mark, traced from the logo (blink-promo src/logo-shape.json), viewBox 0 0 200 141.7.
const CREAM = ["M154.8 54.8 L144.8 56.4 L139.9 57.8 L134.1 59.9 L129.5 62.0 L124.2 65.0 L120.0 67.8 L116.0 71.0 L112.2 74.4 L108.9 78.2 L105.7 82.2 L102.4 87.3 L98.1 95.4 L93.0 107.6 L92.2 108.1 L91.4 107.6 L90.6 103.6 L88.9 98.8 L86.3 94.5 L83.5 91.5 L81.8 90.3 L76.3 87.8 L70.3 86.8 L55.0 86.8 L52.0 87.1 L49.0 87.6 L45.1 88.9 L39.8 92.0 L36.0 95.3 L32.9 99.3 L9.2 138.5 L8.4 140.3 L8.5 141.3 L9.5 141.7 L39.0 141.7 L128.5 141.6 L133.5 140.9 L137.5 139.7 L143.0 137.3 L149.0 133.4 L154.3 128.7 L158.2 124.0 L194.0 66.0 L195.4 63.2 L195.9 61.3 L195.8 59.3 L194.9 57.5 L193.3 56.2 L190.4 55.3 L185.3 54.9Z", "M66.0 0.1 L60.0 1.3 L56.2 2.5 L51.5 4.7 L44.8 9.3 L39.2 15.2 L36.2 19.3 L32.1 26.4 L0.8 82.5 L0.0 84.4 L0.3 85.3 L4.4 85.5 L18.6 84.7 L30.8 83.2 L38.8 81.8 L47.7 79.5 L55.5 76.9 L62.9 73.7 L69.3 70.4 L74.4 67.1 L79.3 63.5 L83.9 59.4 L87.5 55.7 L91.9 50.2 L96.0 44.3 L105.8 28.8 L109.9 22.9 L113.2 19.0 L119.0 13.3 L122.9 10.0 L127.0 7.0 L135.8 1.9 L136.5 1.2 L136.4 0.3 L135.4 0.0Z"];
const ORANGE = ["M154.6 0.1 L151.5 0.5 L145.6 2.0 L139.0 4.6 L132.0 8.7 L126.3 13.1 L120.6 18.9 L115.1 26.2 L105.7 41.9 L103.4 46.5 L103.4 47.4 L105.3 47.8 L149.1 46.8 L157.2 46.8 L161.3 46.3 L164.2 45.6 L169.9 43.4 L173.4 41.2 L176.6 38.7 L178.7 36.5 L181.9 32.5 L199.9 1.8 L200.0 0.8 L199.4 0.1 L198.3 0.0Z"];

export function roadmapCard() {
  const markW = 104;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #0e1913 0%, #0f1b15 45%, #1d2a21 100%)",
        }}
      >
        <svg width={markW} height={markW * 0.7085} viewBox="0 0 200 141.7">
          {CREAM.map((d) => <path key={d.slice(0, 12)} d={d} fill="#f6eadc" />)}
          {ORANGE.map((d) => <path key={d.slice(0, 12)} d={d} fill="#f08030" />)}
        </svg>
        <div style={{ width: 2, height: 70, background: "rgba(246,243,233,0.28)", marginLeft: 40, marginRight: 36 }} />
        <div style={{ display: "flex", fontSize: 88, color: "#f6f3e9", letterSpacing: -2.2, lineHeight: 1, marginTop: -6 }}>Roadmap</div>
      </div>
    ),
    { ...CARD_SIZE },
  );
}
