// Canvas-drawn textures for the 3D scenes: labels, stock logos on a light disc, receipt faces.
import * as THREE from "three";

export const PAL = {
  bg: "#0e1913", raised: "#13211a", line: "#24342b", line2: "#34483c", cream: "#e9e6da", hi: "#f6f3e9",
  sage: "#b0bdb5", moss: "#93a49a", copper: "#de9e76", hot: "#f08030", warn: "#b8573a", clay: "#2f4539", clay2: "#3a5245",
  body: "#7d9286", body2: "#91a598", floor: "#1d2e25",
};

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!;
  draw(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

/** Uppercase instrument label, transparent background. Aspect 4:1. */
export function labelTex(text: string, color = PAL.cream, size = 40) {
  return canvasTex(512, 128, (c) => {
    c.font = `500 ${size}px ${MONO}`;
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text.toUpperCase(), 256, 64);
  });
}

/** Camera-facing chip label: text on a dark plate sized to the text, so it reads over any geometry. Returns texture + aspect. */
export function chipTex(text: string, color = PAL.hi, accent?: string, weight = 600, border = 4) {
  const H = 112, F = 56, pad = 30;
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `${weight} ${F}px ${MONO}`;
  const label = text.toUpperCase();
  const tw = Math.ceil(probe.measureText(label).width + (accent ? 34 : 0));
  const W = tw + pad * 2;
  const tex = canvasTex(W, H, (c) => {
    c.fillStyle = "rgba(10,20,15,0.86)";
    c.fillRect(0, 0, W, H);
    c.strokeStyle = accent ?? PAL.line2; c.lineWidth = border; c.strokeRect(border / 2, border / 2, W - border, H - border);
    let x = pad;
    if (accent) { c.fillStyle = accent; c.beginPath(); c.arc(x + 10, H / 2, 10, 0, Math.PI * 2); c.fill(); x += 34; }
    c.font = `${weight} ${F}px ${MONO}`;
    c.fillStyle = color; c.textBaseline = "middle"; c.textAlign = "left";
    c.fillText(label, x, H / 2 + 3);
  });
  return { tex, aspect: W / H };
}

const WIDE = new Set(["AMD", "UBER", "V", "COIN", "AVGO", "SPCX", "RBLX"]);

/** Stock logo on a light disc (same treatment as StockLogo). Redraws once the SVG has loaded. */
export function logoTex(ticker: string, onReady?: () => void) {
  const disc = (c: CanvasRenderingContext2D) => {
    c.fillStyle = "#c98a63"; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#f4f1e8"; c.beginPath(); c.arc(128, 128, 112, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#de9e76"; c.lineWidth = 4; c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.stroke();
  };
  const t = canvasTex(256, 256, disc);
  const img = new Image();
  img.onload = () => {
    const c = (t.image as HTMLCanvasElement).getContext("2d")!;
    disc(c);
    const k = WIDE.has(ticker) ? 150 : 112;
    c.drawImage(img, 128 - k / 2, 128 - k / 2, k, k);
    t.needsUpdate = true;
    onReady?.();
  };
  img.src = `/stocks/${ticker}.svg`;
  return t;
}

/** Receipt face: bvTICKER on paper, used on the back of the coins and on the hero ticket. */
export function receiptTex(ticker: string, round = true) {
  return canvasTex(256, round ? 256 : 128, (c) => {
    const h = round ? 256 : 128;
    c.fillStyle = round ? "#c98a63" : PAL.hi; c.fillRect(0, 0, 256, h);
    if (round) { c.fillStyle = PAL.raised; c.beginPath(); c.arc(128, 128, 112, 0, Math.PI * 2); c.fill(); }
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = round ? PAL.copper : PAL.bg;
    c.font = `600 ${ticker.length > 3 ? 40 : 46}px ${MONO}`;
    c.fillText(`bv${ticker}`, 128, round ? 112 : 52);
    c.fillStyle = round ? PAL.sage : "#5b6b61";
    c.font = `500 17px ${MONO}`;
    c.fillText(round ? "BLINK RECEIPT" : "BLINK RECEIPT 1:1", 128, round ? 152 : 92);
    if (round) c.fillText("1 : 1", 128, 178);
  });
}
