"use client";
// 3D gating: WebGL only on desktop (>=768px), with motion allowed and WebGL available. Everything else gets the 2D fallback.
import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement("canvas");
    webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return webgl;
}

const RM = "(prefers-reduced-motion: reduce)";
const WIDE = "(min-width: 768px)";
function subscribe(f: () => void) {
  const a = matchMedia(RM), b = matchMedia(WIDE);
  a.addEventListener("change", f); b.addEventListener("change", f);
  return () => { a.removeEventListener("change", f); b.removeEventListener("change", f); };
}

/** true when the 3D canvases may mount. false on the server and before hydration. */
export function use3D() {
  return useSyncExternalStore(subscribe, () => !matchMedia(RM).matches && matchMedia(WIDE).matches && hasWebGL(), () => false);
}

/** true when the user asked for reduced motion. */
export function useReduced() {
  return useSyncExternalStore(subscribe, () => matchMedia(RM).matches, () => false);
}

/** Viewport visibility of an element (canvases pause their frameloop when this is false). */
export function useInView(ref: RefObject<Element | null>, margin = "200px") {
  const [v, setV] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setV(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return v;
}
