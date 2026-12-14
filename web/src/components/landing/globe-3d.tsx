"use client";
/* eslint-disable react-hooks/immutability -- R3F mutates three.js objects inside useFrame/useEffect by design */
// Network globe: Robinhood Chain as the core (with the Blink eyes), live chains orbiting on arcs carrying pulses, soon chains translucent.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { PAL, chipTex } from "./tex";

export type GlobeProps = { live: string[]; soon: string[]; hot: number | null; active: boolean; onHot: (i: number | null) => void };

const R_LIVE = 3.1;
const R_SOON = 4.4;
const TILT = new THREE.Euler(0.42, 0, 0.12);
const TILT2 = new THREE.Euler(-0.3, 0, -0.2);
const SEG = 28;

function nodePos(i: number, n: number, r: number, t: number, speed: number, tilt: THREE.Euler, out: THREE.Vector3) {
  const a = (i / n) * Math.PI * 2 + t * speed;
  return out.set(Math.cos(a) * r, 0, Math.sin(a) * r).applyEuler(tilt);
}

function Sprite({ chip, h, refObj, order = 30 }: { chip: { tex: THREE.Texture; aspect: number }; h: number; refObj?: React.Ref<THREE.Sprite>; order?: number }) {
  return (
    <sprite ref={refObj} scale={[h * chip.aspect, h, 1]} renderOrder={order}>
      <spriteMaterial map={chip.tex} transparent depthWrite={false} depthTest={false} sizeAttenuation={false} />
    </sprite>
  );
}

function Core() {
  const eyes = useRef<THREE.Group>(null);
  const label = useMemo(() => chipTex("Robinhood Chain", PAL.hi, PAL.copper, 500, 2), []);
  useFrame(({ clock }) => {
    if (eyes.current) eyes.current.scale.y = THREE.MathUtils.lerp(eyes.current.scale.y, clock.elapsedTime % 3.8 > 3.65 ? 0.08 : 1, 0.45);
  });
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1.15, 48, 32]} />
        <meshStandardMaterial color={PAL.body} roughness={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2 + TILT.x, 0, TILT.z]}>
        <torusGeometry args={[1.32, 0.018, 8, 96]} />
        <meshStandardMaterial color={PAL.copper} roughness={0.6} metalness={0.3} />
      </mesh>
      <group ref={eyes} position={[0, 0.22, 1.04]}>
        {[-0.27, 0.27].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh scale={[1, 1.3, 0.45]}><sphereGeometry args={[0.15, 20, 14]} /><meshStandardMaterial color={PAL.hi} roughness={0.6} /></mesh>
            <mesh position={[0.02, -0.03, 0.06]} scale={[1, 1.2, 0.5]}><sphereGeometry args={[0.065, 14, 10]} /><meshStandardMaterial color={PAL.bg} /></mesh>
          </group>
        ))}
      </group>
      <group position={[0, -0.5, 1.2]}><Sprite chip={label} h={0.022} order={29} /></group>
    </group>
  );
}

function LiveNode({ i, n, name, hot, onHot }: { i: number; n: number; name: string; hot: boolean; onHot: (i: number | null) => void }) {
  const g = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const label = useMemo(() => chipTex(name, PAL.hi, undefined, 500, 2), [name]);
  const labelHot = useMemo(() => chipTex(name, PAL.copper, PAL.copper, 500, 2), [name]);
  const lg = useRef<THREE.Group>(null);
  const sp = useRef<THREE.Sprite>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const geo = useMemo(() => new THREE.BufferGeometry().setFromPoints(Array.from({ length: SEG + 1 }, () => new THREE.Vector3())), []);
  const line = useMemo(() => new THREE.Line(geo, new THREE.LineBasicMaterial({ color: PAL.line2 })), [geo]);
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    nodePos(i, n, R_LIVE, t, 0.09, TILT, v);
    g.current?.position.copy(v);
    // arc: core surface -> lifted midpoint -> node
    curve.v0.copy(v).normalize().multiplyScalar(1.2);
    curve.v2.copy(v);
    curve.v1.copy(v).multiplyScalar(0.55).add(new THREE.Vector3(0, 1.1, 0));
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k <= SEG; k++) { const p = curve.getPoint(k / SEG); pos.setXYZ(k, p.x, p.y, p.z); }
    pos.needsUpdate = true;
    (line.material as THREE.LineBasicMaterial).color.set(hot ? PAL.copper : PAL.line2);
    if (pulse.current) pulse.current.position.copy(curve.getPoint((t * 0.45 + i / n) % 1));
    if (mat.current) mat.current.emissiveIntensity = THREE.MathUtils.lerp(mat.current.emissiveIntensity, hot ? 0.5 : 0, 0.12);
    if (sp.current) {
      (sp.current.material as THREE.SpriteMaterial).map = hot ? labelHot.tex : label.tex;
      sp.current.renderOrder = hot ? 60 : 30 + Math.round(v.z * 4); // nearer labels draw last
      // fade labels on the far side of the orbit
      (sp.current.material as THREE.SpriteMaterial).opacity = hot ? 1 : THREE.MathUtils.clamp(0.6 + v.z / 5, 0.3, 1);
    }
    // push the label outward from the core so it does not sit over the centre
    if (lg.current) { const d = Math.hypot(v.x, v.y) || 1; lg.current.position.set(-(v.x / d) * 0.15, 0.4, 0); } // nudge toward the centre so edge labels stay in frame
  });
  return (
    <>
      <primitive object={line} />
      <mesh ref={pulse}>
        <sphereGeometry args={[0.055, 10, 8]} />
        <meshStandardMaterial color={PAL.copper} emissive={PAL.hot} emissiveIntensity={0.5} />
      </mesh>
      <group ref={g}>
        <mesh
          onPointerOver={(e) => { e.stopPropagation(); onHot(i); document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { onHot(null); document.body.style.cursor = ""; }}
          onClick={(e) => { e.stopPropagation(); onHot(i); }}
        >
          <sphereGeometry args={[0.28, 32, 20]} />
          <meshStandardMaterial ref={mat} color={PAL.cream} emissive={PAL.copper} emissiveIntensity={0} roughness={0.85} />
        </mesh>
        <group ref={lg} position={[0, 0.42, 0]}><Sprite chip={label} h={0.026} refObj={sp} /></group>
      </group>
    </>
  );
}

function SoonNode({ i, n, name }: { i: number; n: number; name: string }) {
  const g = useRef<THREE.Group>(null);
  const label = useMemo(() => chipTex(name, PAL.sage, undefined, 400, 2), [name]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => { g.current?.position.copy(nodePos(i, n, R_SOON, clock.elapsedTime, -0.05, TILT2, v)); });
  return (
    <group ref={g}>
      <mesh>
        <sphereGeometry args={[0.2, 24, 16]} />
        <meshStandardMaterial color={PAL.sage} transparent opacity={0.3} roughness={1} depthWrite={false} />
      </mesh>
      <group position={[0, 0.34, 0]}><Sprite chip={label} h={0.021} order={10} /></group>
    </group>
  );
}

function Orbit({ r, tilt }: { r: number; tilt: THREE.Euler }) {
  return (
    <mesh rotation={[Math.PI / 2 + tilt.x, tilt.y, tilt.z]}>
      <torusGeometry args={[r, 0.006, 4, 160]} />
      <meshBasicMaterial color={PAL.line2} />
    </mesh>
  );
}

function Rig({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const reduced = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  useFrame(({ pointer }) => {
    if (!g.current) return;
    const k = reduced ? 0 : 1;
    g.current.rotation.y = THREE.MathUtils.lerp(g.current.rotation.y, pointer.x * 0.1 * k, 0.04);
    g.current.rotation.x = THREE.MathUtils.lerp(g.current.rotation.x, -pointer.y * 0.05 * k, 0.04);
  });
  return <group ref={g}>{children}</group>;
}

// Labels use sizeAttenuation=false (constant screen size, h is a fraction of the view height), so zooming out to fit never shrinks them.
/** Fit the whole outer orbit plus label overhang into the canvas at any aspect, with a margin. */
const FIT_R = R_SOON / 0.89; // outer orbit fills ~89% of the width; labels are tucked inside
function Fit() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const v = THREE.MathUtils.degToRad(camera.fov) / 2;
    const h = Math.atan(Math.tan(v) * aspect);
    const dist = Math.max(FIT_R / Math.tan(h), (FIT_R * 0.62) / Math.tan(v));
    camera.position.set(0, dist * 0.15, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function Loop({ active }: { active: boolean }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { setFrameloop(active ? "always" : "demand"); invalidate(); }, [active, setFrameloop, invalidate]);
  return null;
}

export default function Globe3D({ live, soon, hot, active, onHot }: GlobeProps) {
  return (
    <Canvas aria-hidden dpr={[1, 1.75]} frameloop="demand" camera={{ position: [0, 1.8, 11.5], fov: 40 }}>
      <Loop active={active} />
      <Fit />
      <color attach="background" args={[PAL.bg]} />
      <hemisphereLight args={["#f3efe4", "#1c2b23", 1.0]} />
      <directionalLight position={[4, 6, 6]} intensity={2.0} color="#fff3e6" />
      <directionalLight position={[-5, 2, -6]} intensity={1.1} color={PAL.copper} />
      <Rig>
        <Core />
        <Orbit r={R_LIVE} tilt={TILT} />
        <Orbit r={R_SOON} tilt={TILT2} />
        {live.map((name, i) => <LiveNode key={name} i={i} n={live.length} name={name} hot={hot === i} onHot={onHot} />)}
        {soon.map((name, i) => <SoonNode key={name} i={i} n={soon.length} name={name} />)}
      </Rig>
    </Canvas>
  );
}
